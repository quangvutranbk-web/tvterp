import { Router } from "express";

import { db, workerSkillMatrixTable, workersTable, productsTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { workerId, productId, experienceLevel } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (workerId) conditions.push(eq(workerSkillMatrixTable.workerId, Number(workerId)));
  if (productId) conditions.push(eq(workerSkillMatrixTable.productId, Number(productId)));
  if (experienceLevel) conditions.push(eq(workerSkillMatrixTable.experienceLevel, experienceLevel));

  const rows = await db
    .select()
    .from(workerSkillMatrixTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(workerSkillMatrixTable.updatedAt));

  const workers = await db.select().from(workersTable);
  const products = await db.select().from(productsTable);
  const workerMap = Object.fromEntries(workers.map((w) => [w.id, w]));
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

  const enriched = rows.map((r) => ({
    ...r,
    workerName: workerMap[r.workerId]?.fullName ?? null,
    productName: r.productId ? productMap[r.productId]?.name ?? null : null,
  }));

  res.json(enriched);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(workerSkillMatrixTable).values({
    workerId: body.workerId,
    productId: body.productId ?? null,
    moldId: body.moldId ?? null,
    machineId: body.machineId ?? null,
    experienceLevel: body.experienceLevel ?? "new",
    totalRuns: body.totalRuns ?? 0,
    lastRunDate: body.lastRunDate ?? null,
    qcApproved: body.qcApproved ?? false,
    note: body.note ?? null,
  }).returning();
  const workers = await db.select().from(workersTable);
  const products = await db.select().from(productsTable);
  const workerMap = Object.fromEntries(workers.map((w) => [w.id, w]));
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  res.status(201).json({
    ...row,
    workerName: workerMap[row.workerId]?.fullName ?? null,
    productName: row.productId ? productMap[row.productId]?.name ?? null : null,
  });
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(workerSkillMatrixTable)
    .set({
      workerId: body.workerId,
      productId: body.productId ?? null,
      moldId: body.moldId ?? null,
      machineId: body.machineId ?? null,
      experienceLevel: body.experienceLevel,
      totalRuns: body.totalRuns ?? 0,
      lastRunDate: body.lastRunDate ?? null,
      qcApproved: body.qcApproved ?? false,
      note: body.note ?? null,
      updatedAt: new Date(),
    })
    .where(eq(workerSkillMatrixTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  const workers = await db.select().from(workersTable);
  const products = await db.select().from(productsTable);
  const workerMap = Object.fromEntries(workers.map((w) => [w.id, w]));
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  res.json({
    ...row,
    workerName: workerMap[row.workerId]?.fullName ?? null,
    productName: row.productId ? productMap[row.productId]?.name ?? null : null,
  });
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(workerSkillMatrixTable).where(eq(workerSkillMatrixTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
