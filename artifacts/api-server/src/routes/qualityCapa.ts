import { Router } from "express";
import { db, capaActionsTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { status, effectivenessResult } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (status) conditions.push(eq(capaActionsTable.status, status));
  if (effectivenessResult) conditions.push(eq(capaActionsTable.effectivenessResult, effectivenessResult));

  const rows = await db
    .select()
    .from(capaActionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(capaActionsTable.createdAt));

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(capaActionsTable).values({
    capaNo: body.capaNo,
    linkedComplaintNo: body.linkedComplaintNo ?? null,
    linkedNcpNo: body.linkedNcpNo ?? null,
    problemDescription: body.problemDescription,
    rootCause: body.rootCause ?? null,
    temporaryAction: body.temporaryAction ?? null,
    correctiveAction: body.correctiveAction ?? null,
    preventiveAction: body.preventiveAction ?? null,
    responsiblePerson: body.responsiblePerson ?? null,
    dueDate: body.dueDate ?? null,
    effectivenessCheckDate: body.effectivenessCheckDate ?? null,
    effectivenessResult: body.effectivenessResult ?? "pending",
    status: body.status ?? "open",
    d1Team: body.d1Team ?? null,
    d2Problem: body.d2Problem ?? null,
    d3Containment: body.d3Containment ?? null,
    d4RootCause: body.d4RootCause ?? null,
    d5CorrectiveAction: body.d5CorrectiveAction ?? null,
    d6Implement: body.d6Implement ?? null,
    d7Prevent: body.d7Prevent ?? null,
    d8Closure: body.d8Closure ?? null,
    note: body.note ?? null,
  }).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(capaActionsTable).set({
    capaNo: body.capaNo,
    linkedComplaintNo: body.linkedComplaintNo ?? null,
    linkedNcpNo: body.linkedNcpNo ?? null,
    problemDescription: body.problemDescription,
    rootCause: body.rootCause ?? null,
    temporaryAction: body.temporaryAction ?? null,
    correctiveAction: body.correctiveAction ?? null,
    preventiveAction: body.preventiveAction ?? null,
    responsiblePerson: body.responsiblePerson ?? null,
    dueDate: body.dueDate ?? null,
    effectivenessCheckDate: body.effectivenessCheckDate ?? null,
    effectivenessResult: body.effectivenessResult ?? "pending",
    status: body.status ?? "open",
    d1Team: body.d1Team ?? null,
    d2Problem: body.d2Problem ?? null,
    d3Containment: body.d3Containment ?? null,
    d4RootCause: body.d4RootCause ?? null,
    d5CorrectiveAction: body.d5CorrectiveAction ?? null,
    d6Implement: body.d6Implement ?? null,
    d7Prevent: body.d7Prevent ?? null,
    d8Closure: body.d8Closure ?? null,
    note: body.note ?? null,
    updatedAt: new Date(),
  }).where(eq(capaActionsTable.id, id)).returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(capaActionsTable).where(eq(capaActionsTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
