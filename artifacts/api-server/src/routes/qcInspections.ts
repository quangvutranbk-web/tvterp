import { Router } from "express";

import { db, qcLineInspectionsTable, productsTable, machinesTable } from "@workspace/db";
import { and, eq, gte, lte, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { machineId, productionOrderNo, status, dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (machineId) conditions.push(eq(qcLineInspectionsTable.machineId, Number(machineId)));
  if (productionOrderNo) conditions.push(eq(qcLineInspectionsTable.productionOrderNo, productionOrderNo));
  if (status) conditions.push(eq(qcLineInspectionsTable.status, status));
  if (dateFrom) conditions.push(gte(qcLineInspectionsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(qcLineInspectionsTable.createdAt, new Date(dateTo)));

  const rows = await db
    .select()
    .from(qcLineInspectionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(qcLineInspectionsTable.createdAt));

  const products = await db.select().from(productsTable);
  const machines = await db.select().from(machinesTable);
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  // Mark overdue: scheduled but not done within 2.5 hours
  const now = new Date();
  const enriched = rows.map((r) => {
    let finalStatus = r.status;
    if (r.status === "pending" && r.scheduledTime) {
      const scheduled = new Date(r.scheduledTime);
      const diffHours = (now.getTime() - scheduled.getTime()) / (1000 * 60 * 60);
      if (diffHours > 2.5) finalStatus = "overdue";
    }
    return {
      ...r,
      status: finalStatus,
      productWeightG: r.productWeightG ? Number(r.productWeightG) : null,
      productName: r.productId ? productMap[r.productId]?.name ?? null : null,
      machineName: r.machineId ? machineMap[r.machineId]?.name ?? null : null,
    };
  });

  res.json(enriched);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;

  // Auto check weight against BOM standard if productId provided
  let weightStatus: string | null = null;
  if (body.productId && body.productWeightG) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, body.productId));
    if (product?.standardWeightG) {
      const std = Number(product.standardWeightG);
      const tolPlus = Number(product.weightTolerancePlusG ?? 0);
      const tolMinus = Number(product.weightToleranceMinusG ?? 0);
      const actual = Number(body.productWeightG);
      if (actual > std + tolPlus) weightStatus = "overweight";
      else if (actual < std - tolMinus) weightStatus = "underweight";
      else weightStatus = "ok";
    }
  }

  const [row] = await db.insert(qcLineInspectionsTable).values({
    productionOrderNo: body.productionOrderNo ?? null,
    productId: body.productId ?? null,
    machineId: body.machineId ?? null,
    workerId: body.workerId ?? null,
    scheduledTime: body.scheduledTime ? new Date(body.scheduledTime) : null,
    inspectionTime: body.inspectionTime ? new Date(body.inspectionTime) : null,
    inspector: body.inspector ?? null,
    productWeightG: body.productWeightG?.toString() ?? null,
    visualResult: body.visualResult ?? "pending",
    dimensionResult: body.dimensionResult ?? "pending",
    colorResult: body.colorResult ?? "pending",
    sampleQty: body.sampleQty ?? 5,
    okQty: body.okQty ?? 0,
    ngQty: body.ngQty ?? 0,
    weightStatus,
    status: body.status ?? "pending",
    note: body.note ?? null,
  }).returning();

  res.status(201).json({ ...row, productWeightG: row.productWeightG ? Number(row.productWeightG) : null });
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;

  let weightStatus: string | null = null;
  if (body.productId && body.productWeightG) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, body.productId));
    if (product?.standardWeightG) {
      const std = Number(product.standardWeightG);
      const tolPlus = Number(product.weightTolerancePlusG ?? 0);
      const tolMinus = Number(product.weightToleranceMinusG ?? 0);
      const actual = Number(body.productWeightG);
      if (actual > std + tolPlus) weightStatus = "overweight";
      else if (actual < std - tolMinus) weightStatus = "underweight";
      else weightStatus = "ok";
    }
  }

  const [row] = await db.update(qcLineInspectionsTable)
    .set({
      productionOrderNo: body.productionOrderNo ?? null,
      productId: body.productId ?? null,
      machineId: body.machineId ?? null,
      workerId: body.workerId ?? null,
      scheduledTime: body.scheduledTime ? new Date(body.scheduledTime) : null,
      inspectionTime: body.inspectionTime ? new Date(body.inspectionTime) : null,
      inspector: body.inspector ?? null,
      productWeightG: body.productWeightG?.toString() ?? null,
      visualResult: body.visualResult ?? "pending",
      dimensionResult: body.dimensionResult ?? "pending",
      colorResult: body.colorResult ?? "pending",
      sampleQty: body.sampleQty ?? 5,
      okQty: body.okQty ?? 0,
      ngQty: body.ngQty ?? 0,
      weightStatus,
      status: body.status ?? "pending",
      note: body.note ?? null,
    })
    .where(eq(qcLineInspectionsTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json({ ...row, productWeightG: row.productWeightG ? Number(row.productWeightG) : null });
});

export default router;
