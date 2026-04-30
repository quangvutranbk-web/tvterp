import { Router } from "express";

import { db, ngRecordsTable, countermeasuresTable, productsTable, machinesTable } from "@workspace/db";
import { and, eq, gte, lte, desc, sql } from "drizzle-orm";

const router = Router();

router.get("/dashboard", async (req, res): Promise<void> => {
  const { dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (dateFrom) conditions.push(gte(ngRecordsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(ngRecordsTable.createdAt, new Date(dateTo)));

  const rows = await db
    .select()
    .from(ngRecordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const products = await db.select().from(productsTable);
  const machines = await db.select().from(machinesTable);
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  const totalNgQty = rows.reduce((s, r) => s + r.ngQty, 0);
  const openIssues = rows.filter((r) => r.status === "open").length;

  // By NG type
  const byTypeMap: Record<string, number> = {};
  for (const r of rows) {
    byTypeMap[r.ngType] = (byTypeMap[r.ngType] ?? 0) + r.ngQty;
  }
  const byNgType = Object.entries(byTypeMap)
    .map(([type, qty]) => ({ type, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 10);

  // By product
  const byProductMap: Record<number, number> = {};
  for (const r of rows) {
    if (r.productId) byProductMap[r.productId] = (byProductMap[r.productId] ?? 0) + r.ngQty;
  }
  const byProduct = Object.entries(byProductMap).map(([id, qty]) => ({
    productId: Number(id),
    productName: productMap[Number(id)]?.name ?? `SP #${id}`,
    qty,
  })).sort((a, b) => b.qty - a.qty).slice(0, 5);

  // By machine
  const byMachineMap: Record<number, number> = {};
  for (const r of rows) {
    if (r.machineId) byMachineMap[r.machineId] = (byMachineMap[r.machineId] ?? 0) + r.ngQty;
  }
  const byMachine = Object.entries(byMachineMap).map(([id, qty]) => ({
    machineId: Number(id),
    machineName: machineMap[Number(id)]?.name ?? `Máy #${id}`,
    qty,
  })).sort((a, b) => b.qty - a.qty).slice(0, 5);

  // Trend by day (last 30 records grouped by date)
  const trendMap: Record<string, number> = {};
  for (const r of rows) {
    const date = r.recordDate ?? r.createdAt.toISOString().slice(0, 10);
    trendMap[date] = (trendMap[date] ?? 0) + r.ngQty;
  }
  const trend = Object.entries(trendMap)
    .map(([date, qty]) => ({ date, qty }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const totalNgPercent = rows.length > 0
    ? rows.reduce((s, r) => s + Number(r.ngPercent ?? 0), 0) / rows.length
    : 0;

  const costTotal = rows.reduce((s, r) => s + Number(r.costEstimate ?? 0), 0);

  res.json({
    totalNgQty,
    totalNgPercent: Math.round(totalNgPercent * 10) / 10,
    openIssues,
    costTotal,
    byProduct,
    byMachine,
    byMold: [],
    byWorker: [],
    byNgType,
    trend,
  });
});

router.get("/countermeasures-suggest", async (req, res): Promise<void> => {
  const { ngType } = req.query as Record<string, string>;
  if (!ngType) { void res.status(400).json({ message: "ngType required" }); return; }

  const rows = await db
    .select()
    .from(countermeasuresTable)
    .where(and(eq(countermeasuresTable.ngType, ngType), eq(countermeasuresTable.status, "active")))
    .orderBy(desc(countermeasuresTable.usageCount));

  res.json(rows);
});

router.get("/", async (req, res): Promise<void> => {
  const { machineId, productId, ngType, status, dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (machineId) conditions.push(eq(ngRecordsTable.machineId, Number(machineId)));
  if (productId) conditions.push(eq(ngRecordsTable.productId, Number(productId)));
  if (ngType) conditions.push(eq(ngRecordsTable.ngType, ngType));
  if (status) conditions.push(eq(ngRecordsTable.status, status));
  if (dateFrom) conditions.push(gte(ngRecordsTable.createdAt, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(ngRecordsTable.createdAt, new Date(dateTo)));

  const rows = await db
    .select()
    .from(ngRecordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(ngRecordsTable.createdAt));

  const products = await db.select().from(productsTable);
  const machines = await db.select().from(machinesTable);
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  res.json(rows.map((r) => ({
    ...r,
    ngPercent: r.ngPercent ? Number(r.ngPercent) : null,
    costEstimate: r.costEstimate ? Number(r.costEstimate) : null,
    productName: r.productId ? productMap[r.productId]?.name ?? null : null,
    machineName: r.machineId ? machineMap[r.machineId]?.name ?? null : null,
  })));
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(ngRecordsTable).values({
    productionOrderNo: body.productionOrderNo ?? null,
    productId: body.productId ?? null,
    machineId: body.machineId ?? null,
    moldId: body.moldId ?? null,
    workerId: body.workerId ?? null,
    materialLot: body.materialLot ?? null,
    shift: body.shift ?? null,
    recordDate: body.recordDate ?? null,
    ngQty: body.ngQty ?? 0,
    ngPercent: body.ngPercent?.toString() ?? null,
    ngType: body.ngType,
    rootCause: body.rootCause ?? null,
    correctiveAction: body.correctiveAction ?? null,
    preventiveAction: body.preventiveAction ?? null,
    responsiblePerson: body.responsiblePerson ?? null,
    dueDate: body.dueDate ?? null,
    status: body.status ?? "open",
    costEstimate: body.costEstimate?.toString() ?? null,
    note: body.note ?? null,
  }).returning();
  res.status(201).json({ ...row, ngPercent: row.ngPercent ? Number(row.ngPercent) : null });
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(ngRecordsTable)
    .set({
      productionOrderNo: body.productionOrderNo ?? null,
      productId: body.productId ?? null,
      machineId: body.machineId ?? null,
      moldId: body.moldId ?? null,
      workerId: body.workerId ?? null,
      materialLot: body.materialLot ?? null,
      shift: body.shift ?? null,
      recordDate: body.recordDate ?? null,
      ngQty: body.ngQty ?? 0,
      ngPercent: body.ngPercent?.toString() ?? null,
      ngType: body.ngType,
      rootCause: body.rootCause ?? null,
      correctiveAction: body.correctiveAction ?? null,
      preventiveAction: body.preventiveAction ?? null,
      responsiblePerson: body.responsiblePerson ?? null,
      dueDate: body.dueDate ?? null,
      status: body.status ?? "open",
      costEstimate: body.costEstimate?.toString() ?? null,
      note: body.note ?? null,
      updatedAt: new Date(),
    })
    .where(eq(ngRecordsTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json({ ...row, ngPercent: row.ngPercent ? Number(row.ngPercent) : null });
});

export default router;
