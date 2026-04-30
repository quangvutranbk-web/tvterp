import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db, mixingInstructionsTable, productionInstructionsTable, productsTable, scrapMaterialsTable } from "@workspace/db";
import {
  ListMixingInstructionsQueryParams,
  CreateMixingInstructionBody,
  UpdateMixingInstructionParams,
  UpdateMixingInstructionBody,
  DeleteMixingInstructionParams,
  ReleaseMixingInstructionParams,
  ReleaseMixingInstructionBody,
  GenerateMixingInstructionBody,
  RecycleOptimizeBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapMI(row: any) {
  return {
    id: row.id,
    mixingInstructionNo: row.mixingInstructionNo,
    productionOrderId: row.productionOrderId ?? null,
    productionOrderNo: row.productionOrderNo ?? null,
    productionInstructionNo: row.productionInstructionNo ?? "",
    productionInstructionId: row.productionInstructionId ?? null,
    productId: row.productId ?? null,
    bomVersion: row.bomVersion ?? null,
    plannedQty: row.plannedQty,
    virginMaterialCode: row.virginMaterialCode ?? null,
    recycledMaterialCode: row.recycledMaterialCode ?? null,
    colorMasterbatchCode: row.colorMasterbatchCode ?? null,
    additiveCode: row.additiveCode ?? null,
    requiredTotalMaterialKg: Number(row.requiredTotalMaterialKg),
    virginMaterialKg: Number(row.virginMaterialKg),
    recycledMaterialKg: Number(row.recycledMaterialKg),
    colorMasterbatchKg: Number(row.colorMasterbatchKg),
    additiveKg: Number(row.additiveKg),
    allowedRecyclePercent: Number(row.allowedRecyclePercent),
    actualRecyclePercent: Number(row.actualRecyclePercent),
    recycledLotNo: row.recycledLotNo ?? null,
    mixedBy: row.mixedBy ?? null,
    mixedAt: row.mixedAt?.toISOString() ?? null,
    approvedBy: row.approvedBy ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    status: row.status,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/mixing-instructions", async (req, res): Promise<void> => {
  const q = ListMixingInstructionsQueryParams.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: "Invalid query" }); return; }

  const conditions: SQL[] = [];
  if (q.data.status) conditions.push(eq(mixingInstructionsTable.status, q.data.status));
  if (q.data.productionOrderId) conditions.push(eq(mixingInstructionsTable.productionOrderId, q.data.productionOrderId));
  if (q.data.productionInstructionNo) conditions.push(eq(mixingInstructionsTable.productionInstructionNo, q.data.productionInstructionNo));

  const rows = await db
    .select()
    .from(mixingInstructionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(mixingInstructionsTable.createdAt);

  res.json(rows.map(mapMI));
});

router.post("/mixing-instructions", async (req, res): Promise<void> => {
  const body = CreateMixingInstructionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid input", details: body.error }); return; }

  const d = body.data;
  const [row] = await db.insert(mixingInstructionsTable).values({
    mixingInstructionNo: d.mixingInstructionNo,
    productionOrderId: d.productionOrderId ?? null,
    productionOrderNo: d.productionOrderNo ?? null,
    productionInstructionNo: d.productionInstructionNo ?? "",
    productionInstructionId: d.productionInstructionId ?? null,
    productId: d.productId ?? null,
    bomVersion: d.bomVersion ?? null,
    plannedQty: d.plannedQty,
    virginMaterialCode: d.virginMaterialCode ?? null,
    recycledMaterialCode: d.recycledMaterialCode ?? null,
    colorMasterbatchCode: d.colorMasterbatchCode ?? null,
    additiveCode: d.additiveCode ?? null,
    requiredTotalMaterialKg: String(d.requiredTotalMaterialKg),
    virginMaterialKg: String(d.virginMaterialKg),
    recycledMaterialKg: String(d.recycledMaterialKg),
    colorMasterbatchKg: String(d.colorMasterbatchKg),
    additiveKg: String(d.additiveKg),
    allowedRecyclePercent: String(d.allowedRecyclePercent),
    actualRecyclePercent: String(d.actualRecyclePercent),
    recycledLotNo: d.recycledLotNo ?? null,
    mixedBy: d.mixedBy ?? null,
    status: d.status,
    notes: d.notes ?? null,
  }).returning();

  res.status(201).json(mapMI(row));
});

router.patch("/mixing-instructions/:id", async (req, res): Promise<void> => {
  const p = UpdateMixingInstructionParams.safeParse(req.params);
  const body = UpdateMixingInstructionBody.safeParse(req.body);
  if (!p.success || !body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const d = body.data;
  const [row] = await db.update(mixingInstructionsTable).set({
    virginMaterialCode: d.virginMaterialCode ?? null,
    recycledMaterialCode: d.recycledMaterialCode ?? null,
    colorMasterbatchCode: d.colorMasterbatchCode ?? null,
    additiveCode: d.additiveCode ?? null,
    requiredTotalMaterialKg: String(d.requiredTotalMaterialKg),
    virginMaterialKg: String(d.virginMaterialKg),
    recycledMaterialKg: String(d.recycledMaterialKg),
    colorMasterbatchKg: String(d.colorMasterbatchKg),
    additiveKg: String(d.additiveKg),
    allowedRecyclePercent: String(d.allowedRecyclePercent),
    actualRecyclePercent: String(d.actualRecyclePercent),
    recycledLotNo: d.recycledLotNo ?? null,
    mixedBy: d.mixedBy ?? null,
    status: d.status,
    notes: d.notes ?? null,
  }).where(eq(mixingInstructionsTable.id, p.data.id)).returning();

  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapMI(row));
});

router.delete("/mixing-instructions/:id", async (req, res): Promise<void> => {
  const p = DeleteMixingInstructionParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(mixingInstructionsTable).where(eq(mixingInstructionsTable.id, p.data.id));
  res.sendStatus(204);
});

router.post("/mixing-instructions/:id/release", async (req, res): Promise<void> => {
  const p = ReleaseMixingInstructionParams.safeParse(req.params);
  const body = ReleaseMixingInstructionBody.safeParse(req.body);
  if (!p.success || !body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [target] = await db.select().from(mixingInstructionsTable).where(eq(mixingInstructionsTable.id, p.data.id));
  if (!target) { res.status(404).json({ error: "Not found" }); return; }
  if (target.status !== "draft") { res.status(400).json({ error: "Only draft can be released" }); return; }

  const [updated] = await db.update(mixingInstructionsTable).set({
    status: "released",
    approvedBy: body.data.approvedBy,
    approvedAt: new Date(),
  }).where(eq(mixingInstructionsTable.id, p.data.id)).returning();

  res.json(mapMI(updated));
});

// Generate mixing instruction from a Production Instruction
router.post("/mixing/generate", async (req, res): Promise<void> => {
  const body = GenerateMixingInstructionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const { productionInstructionId, availableRecycledKg, recycledLotNo } = body.data;

  const [pi] = await db.select().from(productionInstructionsTable).where(eq(productionInstructionsTable.id, productionInstructionId));
  if (!pi) { res.status(404).json({ error: "Production instruction not found" }); return; }
  if (pi.status !== "released") { res.status(400).json({ error: "Production instruction must be released first" }); return; }

  let maxRecyclePercent = 0;
  let colorMasterbatchPercent = 0;
  let additivePercent = 0;
  let productWeightKg = 0.05;
  let virginMaterialCode = "";
  let colorMasterbatchCode = "";
  let additiveCode = "";

  if (pi.productId) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, pi.productId));
    if (product) {
      maxRecyclePercent = Number(product.maxRecyclePercent ?? 0);
      colorMasterbatchPercent = Number(product.colorMasterbatchPercent ?? 0);
      additivePercent = Number(product.additivePercent ?? 0);
      virginMaterialCode = product.virginMaterialCode ?? "";
    }
  }

  const scrapRate = 1.02;
  const requiredTotalMaterialKg = pi.plannedQty * productWeightKg * scrapRate;
  const maxAllowedRecycledKg = requiredTotalMaterialKg * maxRecyclePercent / 100;
  const recycledMaterialKg = Math.min(availableRecycledKg, maxAllowedRecycledKg);
  const colorMasterbatchKg = requiredTotalMaterialKg * colorMasterbatchPercent / 100;
  const additiveKg = requiredTotalMaterialKg * additivePercent / 100;
  const virginMaterialKg = requiredTotalMaterialKg - recycledMaterialKg - colorMasterbatchKg - additiveKg;
  const actualRecyclePercent = requiredTotalMaterialKg > 0 ? (recycledMaterialKg / requiredTotalMaterialKg) * 100 : 0;

  const mixingInstructionNo = `MI-${pi.instructionNo}-${Date.now()}`;

  const [row] = await db.insert(mixingInstructionsTable).values({
    mixingInstructionNo,
    productionInstructionNo: pi.instructionNo,
    productionInstructionId: pi.id,
    productId: pi.productId ?? null,
    bomVersion: pi.bomVersion ?? null,
    plannedQty: pi.plannedQty,
    virginMaterialCode: virginMaterialCode || null,
    recycledMaterialCode: recycledLotNo ?? null,
    colorMasterbatchCode: colorMasterbatchCode || null,
    additiveCode: additiveCode || null,
    requiredTotalMaterialKg: requiredTotalMaterialKg.toFixed(3),
    virginMaterialKg: Math.max(0, virginMaterialKg).toFixed(3),
    recycledMaterialKg: recycledMaterialKg.toFixed(3),
    colorMasterbatchKg: colorMasterbatchKg.toFixed(3),
    additiveKg: additiveKg.toFixed(3),
    allowedRecyclePercent: String(maxRecyclePercent),
    actualRecyclePercent: actualRecyclePercent.toFixed(2),
    recycledLotNo: recycledLotNo ?? null,
    status: "draft",
  }).returning();

  res.json(mapMI(row));
});

// Recycle optimization calculator
router.post("/mixing/recycle-optimize", async (req, res): Promise<void> => {
  const body = RecycleOptimizeBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const {
    productId,
    plannedQty,
    availableRecycledKg,
    productWeightKg,
    maxRecyclePercent,
    scrapRate,
    colorMasterbatchPercent = 0,
    additivePercent = 0,
  } = body.data;

  const requiredTotalMaterialKg = plannedQty * productWeightKg * (1 + scrapRate / 100);
  const maxAllowedRecycledKg = requiredTotalMaterialKg * maxRecyclePercent / 100;
  const suggestedRecycledKg = Math.min(availableRecycledKg, maxAllowedRecycledKg);
  const colorMasterbatchKg = requiredTotalMaterialKg * (colorMasterbatchPercent ?? 0) / 100;
  const additiveKg = requiredTotalMaterialKg * (additivePercent ?? 0) / 100;
  const virginMaterialKg = requiredTotalMaterialKg - suggestedRecycledKg - colorMasterbatchKg - additiveKg;
  const actualRecyclePercent = requiredTotalMaterialKg > 0 ? (suggestedRecycledKg / requiredTotalMaterialKg) * 100 : 0;

  // Virgin saved vs no-recycle scenario
  const virginWithoutRecycle = requiredTotalMaterialKg - colorMasterbatchKg - additiveKg;
  const virginSavedKg = virginWithoutRecycle - Math.max(0, virginMaterialKg);

  res.json({
    requiredTotalMaterialKg: Math.round(requiredTotalMaterialKg * 1000) / 1000,
    availableRecycledKg: Math.round(availableRecycledKg * 1000) / 1000,
    maxAllowedRecycledKg: Math.round(maxAllowedRecycledKg * 1000) / 1000,
    suggestedRecycledKg: Math.round(suggestedRecycledKg * 1000) / 1000,
    virginMaterialKg: Math.round(Math.max(0, virginMaterialKg) * 1000) / 1000,
    colorMasterbatchKg: Math.round(colorMasterbatchKg * 1000) / 1000,
    additiveKg: Math.round(additiveKg * 1000) / 1000,
    actualRecyclePercent: Math.round(actualRecyclePercent * 100) / 100,
    virginSavedKg: Math.round(virginSavedKg * 1000) / 1000,
  });
});

export default router;
