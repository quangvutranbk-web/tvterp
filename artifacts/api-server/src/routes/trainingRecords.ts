import { Router } from "express";

import { db, trainingRecordsTable, workersTable, productsTable, workerSkillMatrixTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { workerId, productId, status } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (workerId) conditions.push(eq(trainingRecordsTable.workerId, Number(workerId)));
  if (productId) conditions.push(eq(trainingRecordsTable.productId, Number(productId)));
  if (status) conditions.push(eq(trainingRecordsTable.status, status));

  const rows = await db
    .select()
    .from(trainingRecordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(trainingRecordsTable.createdAt));

  const workers = await db.select().from(workersTable);
  const products = await db.select().from(productsTable);
  const workerMap = Object.fromEntries(workers.map((w) => [w.id, w]));
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

  res.json(rows.map((r) => ({
    ...r,
    workerName: workerMap[r.workerId]?.fullName ?? null,
    productName: r.productId ? productMap[r.productId]?.name ?? null : null,
  })));
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(trainingRecordsTable).values({
    workerId: body.workerId,
    productId: body.productId ?? null,
    moldId: body.moldId ?? null,
    machineId: body.machineId ?? null,
    trainer: body.trainer ?? null,
    qcInspector: body.qcInspector ?? null,
    trainingDate: body.trainingDate ?? null,
    workerSignature: body.workerSignature ?? null,
    qcResult: body.qcResult ?? "pending",
    status: body.status ?? "pending",
    note: body.note ?? null,
  }).returning();
  res.status(201).json(row);
});

router.get("/:id", async (req, res): Promise<void> => {
  const [row] = await db
    .select()
    .from(trainingRecordsTable)
    .where(eq(trainingRecordsTable.id, Number(req.params.id)));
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

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(trainingRecordsTable)
    .set({
      workerId: body.workerId,
      productId: body.productId ?? null,
      moldId: body.moldId ?? null,
      machineId: body.machineId ?? null,
      trainer: body.trainer ?? null,
      qcInspector: body.qcInspector ?? null,
      trainingDate: body.trainingDate ?? null,
      workerSignature: body.workerSignature ?? null,
      qcResult: body.qcResult ?? "pending",
      status: body.status ?? "pending",
      note: body.note ?? null,
      updatedAt: new Date(),
    })
    .where(eq(trainingRecordsTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }

  // If approved and QC result OK, update worker skill to "independent"
  if (body.status === "approved" && body.qcResult === "ok" && row.workerId && row.productId) {
    const existing = await db
      .select()
      .from(workerSkillMatrixTable)
      .where(
        and(
          eq(workerSkillMatrixTable.workerId, row.workerId),
          eq(workerSkillMatrixTable.productId, row.productId)
        )
      );
    if (existing.length > 0) {
      await db.update(workerSkillMatrixTable)
        .set({ experienceLevel: "independent", qcApproved: true, updatedAt: new Date() })
        .where(eq(workerSkillMatrixTable.id, existing[0].id));
    }
  }

  res.json(row);
});

export default router;
