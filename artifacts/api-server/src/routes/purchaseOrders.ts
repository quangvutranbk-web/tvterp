import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, purchaseOrdersTable, purchaseOrderItemsTable, suppliersTable, materialsTable } from "@workspace/db";
import {
  CreatePurchaseOrderBody,
  GetPurchaseOrderParams,
  UpdatePurchaseOrderParams,
  UpdatePurchaseOrderBody,
  DeletePurchaseOrderParams,
  ListPurchaseOrdersResponse,
  GetPurchaseOrderResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildOrder(id: number) {
  const [po] = await db
    .select({
      id: purchaseOrdersTable.id,
      code: purchaseOrdersTable.code,
      supplierId: purchaseOrdersTable.supplierId,
      supplierName: suppliersTable.name,
      status: purchaseOrdersTable.status,
      orderDate: purchaseOrdersTable.orderDate,
      expectedDate: purchaseOrdersTable.expectedDate,
      totalAmount: purchaseOrdersTable.totalAmount,
      notes: purchaseOrdersTable.notes,
      approvedBy: purchaseOrdersTable.approvedBy,
      createdAt: purchaseOrdersTable.createdAt,
    })
    .from(purchaseOrdersTable)
    .leftJoin(suppliersTable, eq(purchaseOrdersTable.supplierId, suppliersTable.id))
    .where(eq(purchaseOrdersTable.id, id));
  if (!po) return null;

  const items = await db
    .select({
      id: purchaseOrderItemsTable.id,
      purchaseOrderId: purchaseOrderItemsTable.purchaseOrderId,
      materialId: purchaseOrderItemsTable.materialId,
      materialCode: materialsTable.code,
      materialName: materialsTable.name,
      materialUnit: materialsTable.unit,
      quantity: purchaseOrderItemsTable.quantity,
      unitPrice: purchaseOrderItemsTable.unitPrice,
      receivedQty: purchaseOrderItemsTable.receivedQty,
      notes: purchaseOrderItemsTable.notes,
    })
    .from(purchaseOrderItemsTable)
    .leftJoin(materialsTable, eq(purchaseOrderItemsTable.materialId, materialsTable.id))
    .where(eq(purchaseOrderItemsTable.purchaseOrderId, id));

  return GetPurchaseOrderResponse.parse({
    ...po,
    supplierName: po.supplierName ?? "",
    expectedDate: po.expectedDate?.toISOString() ?? null,
    totalAmount: Number(po.totalAmount),
    items: items.map((i) => ({
      ...i,
      materialCode: i.materialCode ?? "",
      materialName: i.materialName ?? "",
      materialUnit: i.materialUnit ?? "kg",
      quantity: Number(i.quantity),
      unitPrice: Number(i.unitPrice),
      receivedQty: Number(i.receivedQty),
    })),
  });
}

router.get("/purchase-orders", async (req, res) => {
  const orders = await db.select({ id: purchaseOrdersTable.id }).from(purchaseOrdersTable).orderBy(purchaseOrdersTable.id);
  const results = (await Promise.all(orders.map((o) => buildOrder(o.id)))).filter(Boolean);
  res.json(ListPurchaseOrdersResponse.parse(results));
});

router.post("/purchase-orders", async (req, res) => {
  const body = CreatePurchaseOrderBody.parse(req.body);
  const total = body.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const [po] = await db.insert(purchaseOrdersTable).values({
    code: body.code,
    supplierId: body.supplierId,
    status: body.status,
    orderDate: new Date(body.orderDate),
    expectedDate: body.expectedDate ? new Date(body.expectedDate) : null,
    totalAmount: String(total),
    notes: body.notes ?? null,
  }).returning();
  if (body.items.length > 0) {
    await db.insert(purchaseOrderItemsTable).values(
      body.items.map((i) => ({
        purchaseOrderId: po.id,
        materialId: i.materialId,
        quantity: String(i.quantity),
        unitPrice: String(i.unitPrice),
        notes: i.notes ?? null,
      }))
    );
  }
  const result = await buildOrder(po.id);
  res.status(201).json(result);
});

router.get("/purchase-orders/:id", async (req, res): Promise<void> => {
  const { id } = GetPurchaseOrderParams.parse({ id: Number(req.params.id) });
  const result = await buildOrder(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.put("/purchase-orders/:id", async (req, res): Promise<void> => {
  const { id } = UpdatePurchaseOrderParams.parse({ id: Number(req.params.id) });
  const body = UpdatePurchaseOrderBody.parse(req.body);
  const total = body.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  await db.update(purchaseOrdersTable).set({
    code: body.code,
    supplierId: body.supplierId,
    status: body.status,
    orderDate: new Date(body.orderDate),
    expectedDate: body.expectedDate ? new Date(body.expectedDate) : null,
    totalAmount: String(total),
    notes: body.notes ?? null,
  }).where(eq(purchaseOrdersTable.id, id));
  await db.delete(purchaseOrderItemsTable).where(eq(purchaseOrderItemsTable.purchaseOrderId, id));
  if (body.items.length > 0) {
    await db.insert(purchaseOrderItemsTable).values(
      body.items.map((i) => ({
        purchaseOrderId: id,
        materialId: i.materialId,
        quantity: String(i.quantity),
        unitPrice: String(i.unitPrice),
        notes: i.notes ?? null,
      }))
    );
  }
  const result = await buildOrder(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.delete("/purchase-orders/:id", async (req, res) => {
  const { id } = DeletePurchaseOrderParams.parse({ id: Number(req.params.id) });
  await db.delete(purchaseOrderItemsTable).where(eq(purchaseOrderItemsTable.purchaseOrderId, id));
  await db.delete(purchaseOrdersTable).where(eq(purchaseOrdersTable.id, id));
  res.status(204).send();
});

export default router;
