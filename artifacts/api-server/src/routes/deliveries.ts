import { Router, type IRouter } from "express";
import { eq, and, gte, lte, type SQL } from "drizzle-orm";
import { db, deliveriesTable, customersTable, productsTable } from "@workspace/db";
import * as XLSX from "xlsx";
import {
  CreateDeliveryBody,
  UpdateDeliveryParams,
  UpdateDeliveryBody,
  DeleteDeliveryParams,
  ListDeliveriesQueryParams,
  ListDeliveriesResponse,
  ListDeliveriesResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/deliveries", async (req, res): Promise<void> => {
  const q = ListDeliveriesQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.customerId) conds.push(eq(deliveriesTable.customerId, q.data.customerId));
  if (q.data.status) conds.push(eq(deliveriesTable.status, q.data.status));
  if (q.data.from) conds.push(gte(deliveriesTable.deliveryDate, new Date(q.data.from)));
  if (q.data.to) conds.push(lte(deliveriesTable.deliveryDate, new Date(q.data.to)));

  const rows = await db
    .select({
      id: deliveriesTable.id,
      code: deliveriesTable.code,
      customerOrderId: deliveriesTable.customerOrderId,
      customerId: deliveriesTable.customerId,
      customerName: customersTable.name,
      productId: deliveriesTable.productId,
      productSku: productsTable.sku,
      productName: productsTable.name,
      quantity: deliveriesTable.quantity,
      deliveryDate: deliveriesTable.deliveryDate,
      status: deliveriesTable.status,
      carrier: deliveriesTable.carrier,
      trackingCode: deliveriesTable.trackingCode,
      notes: deliveriesTable.notes,
      createdAt: deliveriesTable.createdAt,
    })
    .from(deliveriesTable)
    .leftJoin(customersTable, eq(customersTable.id, deliveriesTable.customerId))
    .leftJoin(productsTable, eq(productsTable.id, deliveriesTable.productId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(deliveriesTable.id);

  res.json(
    ListDeliveriesResponse.parse(
      rows.map((r) => ({
        ...r,
        customerName: r.customerName ?? "",
        productSku: r.productSku ?? "",
        productName: r.productName ?? "",
      })),
    ),
  );
});

router.post("/deliveries", async (req, res): Promise<void> => {
  const parsed = CreateDeliveryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(deliveriesTable)
    .values({
      code: parsed.data.code,
      customerOrderId: parsed.data.customerOrderId ?? null,
      customerId: parsed.data.customerId,
      productId: parsed.data.productId,
      quantity: parsed.data.quantity,
      deliveryDate: new Date(parsed.data.deliveryDate),
      status: parsed.data.status,
      carrier: parsed.data.carrier ?? null,
      trackingCode: parsed.data.trackingCode ?? null,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  const [prod] = await db.select().from(productsTable).where(eq(productsTable.id, row.productId));
  res.status(201).json(
    ListDeliveriesResponseItem.parse({
      id: row.id,
      code: row.code,
      customerOrderId: row.customerOrderId,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      productId: row.productId,
      productSku: prod?.sku ?? "",
      productName: prod?.name ?? "",
      quantity: row.quantity,
      deliveryDate: row.deliveryDate,
      status: row.status,
      carrier: row.carrier,
      trackingCode: row.trackingCode,
      notes: row.notes,
      createdAt: row.createdAt,
    }),
  );
});

router.patch("/deliveries/:id", async (req, res): Promise<void> => {
  const p = UpdateDeliveryParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateDeliveryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(deliveriesTable)
    .set({
      code: body.data.code,
      customerOrderId: body.data.customerOrderId ?? null,
      customerId: body.data.customerId,
      productId: body.data.productId,
      quantity: body.data.quantity,
      deliveryDate: new Date(body.data.deliveryDate),
      status: body.data.status,
      carrier: body.data.carrier ?? null,
      trackingCode: body.data.trackingCode ?? null,
      notes: body.data.notes ?? null,
    })
    .where(eq(deliveriesTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phiếu giao" });
    return;
  }
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  const [prod] = await db.select().from(productsTable).where(eq(productsTable.id, row.productId));
  res.json(
    ListDeliveriesResponseItem.parse({
      id: row.id,
      code: row.code,
      customerOrderId: row.customerOrderId,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      productId: row.productId,
      productSku: prod?.sku ?? "",
      productName: prod?.name ?? "",
      quantity: row.quantity,
      deliveryDate: row.deliveryDate,
      status: row.status,
      carrier: row.carrier,
      trackingCode: row.trackingCode,
      notes: row.notes,
      createdAt: row.createdAt,
    }),
  );
});

router.delete("/deliveries/:id", async (req, res): Promise<void> => {
  const p = DeleteDeliveryParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(deliveriesTable).where(eq(deliveriesTable.id, p.data.id));
  res.sendStatus(204);
});

router.get("/deliveries/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: deliveriesTable.id,
      deliveryCode: deliveriesTable.code,
      customerName: customersTable.name,
      productName: productsTable.name,
      quantity: deliveriesTable.quantity,
      deliveryDate: deliveriesTable.deliveryDate,
      status: deliveriesTable.status,
    })
    .from(deliveriesTable)
    .leftJoin(customersTable, eq(deliveriesTable.customerId, customersTable.id))
    .leftJoin(productsTable, eq(deliveriesTable.productId, productsTable.id))
    .orderBy(deliveriesTable.id);
  const data = rows.map((r) => ({
    "Mã phiếu giao": r.deliveryCode,
    "Khách hàng": r.customerName ?? "",
    "Sản phẩm": r.productName ?? "",
    "Số lượng": r.quantity,
    "Ngày giao": r.deliveryDate ? new Date(r.deliveryDate).toLocaleDateString("vi-VN") : "",
    "Trạng thái": r.status,
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Giao hàng");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="giao-hang.xlsx"');
  res.send(buf);
});

export default router;
