import { Router } from "express";

import { db, countermeasuresTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { ngType, status } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (ngType) conditions.push(eq(countermeasuresTable.ngType, ngType));
  if (status) conditions.push(eq(countermeasuresTable.status, status));

  const rows = await db
    .select()
    .from(countermeasuresTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(countermeasuresTable.usageCount));

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(countermeasuresTable).values({
    ngType: body.ngType,
    problem: body.problem,
    rootCause: body.rootCause ?? null,
    temporaryAction: body.temporaryAction ?? null,
    permanentAction: body.permanentAction ?? null,
    recommendedMachineSetting: body.recommendedMachineSetting ?? null,
    relatedProductId: body.relatedProductId ?? null,
    relatedMoldId: body.relatedMoldId ?? null,
    relatedMaterial: body.relatedMaterial ?? null,
    effectivenessResult: body.effectivenessResult ?? null,
    usageCount: 0,
    successCount: 0,
    status: body.status ?? "active",
  }).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(countermeasuresTable)
    .set({
      ngType: body.ngType,
      problem: body.problem,
      rootCause: body.rootCause ?? null,
      temporaryAction: body.temporaryAction ?? null,
      permanentAction: body.permanentAction ?? null,
      recommendedMachineSetting: body.recommendedMachineSetting ?? null,
      relatedProductId: body.relatedProductId ?? null,
      relatedMoldId: body.relatedMoldId ?? null,
      relatedMaterial: body.relatedMaterial ?? null,
      effectivenessResult: body.effectivenessResult ?? null,
      status: body.status ?? "active",
      updatedAt: new Date(),
    })
    .where(eq(countermeasuresTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(countermeasuresTable).where(eq(countermeasuresTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
