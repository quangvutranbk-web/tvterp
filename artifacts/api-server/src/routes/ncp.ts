import { Router } from "express";
import { db, nonConformingProductsTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { status, productId, source } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (status) conditions.push(eq(nonConformingProductsTable.status, status));
  if (productId) conditions.push(eq(nonConformingProductsTable.productId, Number(productId)));
  if (source) conditions.push(eq(nonConformingProductsTable.source, source));

  const rows = await db
    .select()
    .from(nonConformingProductsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(nonConformingProductsTable.createdAt));

  res.json(rows);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(nonConformingProductsTable).values({
    ncpNo: body.ncpNo,
    source: body.source ?? "in_process_qc",
    productId: body.productId ?? null,
    productName: body.productName ?? null,
    lotNo: body.lotNo ?? null,
    quantity: body.quantity ?? 0,
    defectType: body.defectType ?? null,
    description: body.description ?? null,
    detectedBy: body.detectedBy ?? null,
    detectedAt: body.detectedAt ? new Date(body.detectedAt) : null,
    location: body.location ?? null,
    status: body.status ?? "waiting_review",
    dispositionDecision: body.dispositionDecision ?? null,
    dispositionNote: body.dispositionNote ?? null,
    approvedBy: body.approvedBy ?? null,
    deliveryBlocked: body.deliveryBlocked ?? true,
    relatedComplaintNo: body.relatedComplaintNo ?? null,
    linkedCapa: body.linkedCapa ?? null,
    actionTaken: body.actionTaken ?? null,
    verifiedBy: body.verifiedBy ?? null,
  }).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const approvedAt = body.approvedBy && !body.approvedAt ? new Date() : (body.approvedAt ? new Date(body.approvedAt) : null);
  const verifiedAt = body.verifiedBy && !body.verifiedAt ? new Date() : (body.verifiedAt ? new Date(body.verifiedAt) : null);
  const [row] = await db.update(nonConformingProductsTable).set({
    ncpNo: body.ncpNo,
    source: body.source ?? "in_process_qc",
    productId: body.productId ?? null,
    productName: body.productName ?? null,
    lotNo: body.lotNo ?? null,
    quantity: body.quantity ?? 0,
    defectType: body.defectType ?? null,
    description: body.description ?? null,
    detectedBy: body.detectedBy ?? null,
    detectedAt: body.detectedAt ? new Date(body.detectedAt) : null,
    location: body.location ?? null,
    status: body.status ?? "waiting_review",
    dispositionDecision: body.dispositionDecision ?? null,
    dispositionNote: body.dispositionNote ?? null,
    approvedBy: body.approvedBy ?? null,
    approvedAt,
    deliveryBlocked: body.deliveryBlocked ?? true,
    relatedComplaintNo: body.relatedComplaintNo ?? null,
    linkedCapa: body.linkedCapa ?? null,
    actionTaken: body.actionTaken ?? null,
    verifiedBy: body.verifiedBy ?? null,
    verifiedAt,
    updatedAt: new Date(),
  }).where(eq(nonConformingProductsTable.id, id)).returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(nonConformingProductsTable).where(eq(nonConformingProductsTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
