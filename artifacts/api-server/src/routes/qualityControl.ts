import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  db,
  qualityInspectionsTable,
  defectsTable,
  productionOrdersTable,
  productsTable,
  workersTable,
} from "@workspace/db";
import {
  CreateQualityInspectionBody,
  GetQualityInspectionParams,
  UpdateQualityInspectionParams,
  UpdateQualityInspectionBody,
  DeleteQualityInspectionParams,
  ListQualityInspectionsResponse,
  GetQualityInspectionResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildInspection(id: number) {
  const [row] = await db
    .select({
      id: qualityInspectionsTable.id,
      code: qualityInspectionsTable.code,
      type: qualityInspectionsTable.type,
      productionOrderId: qualityInspectionsTable.productionOrderId,
      productionOrderCode: productionOrdersTable.code,
      productId: qualityInspectionsTable.productId,
      productName: productsTable.name,
      inspectorId: qualityInspectionsTable.inspectorId,
      inspectorName: workersTable.fullName,
      inspectedQty: qualityInspectionsTable.inspectedQty,
      passedQty: qualityInspectionsTable.passedQty,
      failedQty: qualityInspectionsTable.failedQty,
      status: qualityInspectionsTable.status,
      notes: qualityInspectionsTable.notes,
      inspectedAt: qualityInspectionsTable.inspectedAt,
      createdAt: qualityInspectionsTable.createdAt,
    })
    .from(qualityInspectionsTable)
    .leftJoin(productionOrdersTable, eq(qualityInspectionsTable.productionOrderId, productionOrdersTable.id))
    .leftJoin(productsTable, eq(qualityInspectionsTable.productId, productsTable.id))
    .leftJoin(workersTable, eq(qualityInspectionsTable.inspectorId, workersTable.id))
    .where(eq(qualityInspectionsTable.id, id));
  if (!row) return null;

  const defects = await db.select().from(defectsTable).where(eq(defectsTable.inspectionId, id));

  return GetQualityInspectionResponse.parse({
    ...row,
    inspectedAt: row.inspectedAt?.toISOString() ?? null,
    defects,
  });
}

router.get("/quality-inspections", async (req, res) => {
  const rows = await db.select({ id: qualityInspectionsTable.id }).from(qualityInspectionsTable).orderBy(qualityInspectionsTable.id);
  const results = (await Promise.all(rows.map((r) => buildInspection(r.id)))).filter(Boolean);
  res.json(ListQualityInspectionsResponse.parse(results));
});

router.post("/quality-inspections", async (req, res) => {
  const body = CreateQualityInspectionBody.parse(req.body);
  const [row] = await db.insert(qualityInspectionsTable).values({
    code: body.code,
    type: body.type,
    productionOrderId: body.productionOrderId ?? null,
    productId: body.productId ?? null,
    inspectorId: body.inspectorId ?? null,
    inspectedQty: body.inspectedQty,
    passedQty: body.passedQty,
    failedQty: body.failedQty,
    status: body.status,
    notes: body.notes ?? null,
    inspectedAt: body.inspectedAt ? new Date(body.inspectedAt) : null,
  }).returning();
  if (body.defects && body.defects.length > 0) {
    await db.insert(defectsTable).values(
      body.defects.map((d) => ({
        inspectionId: row.id,
        defectType: d.defectType,
        quantity: d.quantity,
        severity: d.severity,
        description: d.description ?? null,
        actionTaken: d.actionTaken ?? null,
      }))
    );
  }
  const result = await buildInspection(row.id);
  res.status(201).json(result);
});

router.get("/quality-inspections/:id", async (req, res): Promise<void> => {
  const { id } = GetQualityInspectionParams.parse({ id: Number(req.params.id) });
  const result = await buildInspection(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.put("/quality-inspections/:id", async (req, res): Promise<void> => {
  const { id } = UpdateQualityInspectionParams.parse({ id: Number(req.params.id) });
  const body = UpdateQualityInspectionBody.parse(req.body);
  await db.update(qualityInspectionsTable).set({
    code: body.code,
    type: body.type,
    productionOrderId: body.productionOrderId ?? null,
    productId: body.productId ?? null,
    inspectorId: body.inspectorId ?? null,
    inspectedQty: body.inspectedQty,
    passedQty: body.passedQty,
    failedQty: body.failedQty,
    status: body.status,
    notes: body.notes ?? null,
    inspectedAt: body.inspectedAt ? new Date(body.inspectedAt) : null,
  }).where(eq(qualityInspectionsTable.id, id));
  await db.delete(defectsTable).where(eq(defectsTable.inspectionId, id));
  if (body.defects && body.defects.length > 0) {
    await db.insert(defectsTable).values(
      body.defects.map((d) => ({
        inspectionId: id,
        defectType: d.defectType,
        quantity: d.quantity,
        severity: d.severity,
        description: d.description ?? null,
        actionTaken: d.actionTaken ?? null,
      }))
    );
  }
  const result = await buildInspection(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.delete("/quality-inspections/:id", async (req, res) => {
  const { id } = DeleteQualityInspectionParams.parse({ id: Number(req.params.id) });
  await db.delete(defectsTable).where(eq(defectsTable.inspectionId, id));
  await db.delete(qualityInspectionsTable).where(eq(qualityInspectionsTable.id, id));
  res.status(204).send();
});

export default router;
