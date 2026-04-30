import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db, productionInstructionsTable, productsTable, materialsTable } from "@workspace/db";
import {
  CreateProductionInstructionBody,
  UpdateProductionInstructionParams,
  UpdateProductionInstructionBody,
  DeleteProductionInstructionParams,
  ListProductionInstructionsQueryParams,
  GetProductionInstructionParams,
  ReleaseProductionInstructionParams,
  ReleaseProductionInstructionBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapPI(row: any) {
  return {
    id: row.id,
    instructionNo: row.instructionNo,
    productionOrderNo: row.productionOrderNo ?? null,
    customerOrderNo: row.customerOrderNo ?? null,
    productId: row.productId ?? null,
    internalProductCode: row.internalProductCode ?? null,
    customerProductCode: row.customerProductCode ?? null,
    productName: row.productName,
    machineId: row.machineId ?? null,
    moldId: row.moldId ?? null,
    bomSnapshot: row.bomSnapshot ?? [],
    bomVersion: row.bomVersion ?? null,
    standardCycleTime: row.standardCycleTime ? Number(row.standardCycleTime) : null,
    plannedQty: row.plannedQty,
    plannedStartDate: row.plannedStartDate?.toISOString() ?? null,
    plannedEndDate: row.plannedEndDate?.toISOString() ?? null,
    shift: row.shift ?? null,
    operator: row.operator ?? null,
    materialType: row.materialType,
    status: row.status,
    approvedBy: row.approvedBy ?? null,
    approvedAt: row.approvedAt?.toISOString() ?? null,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/production-instructions", async (req, res): Promise<void> => {
  const q = ListProductionInstructionsQueryParams.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: "Invalid query" }); return; }

  const conditions: SQL[] = [];
  if (q.data.status) conditions.push(eq(productionInstructionsTable.status, q.data.status));

  const rows = await db
    .select()
    .from(productionInstructionsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(productionInstructionsTable.createdAt);

  res.json(rows.map(mapPI));
});

router.post("/production-instructions", async (req, res): Promise<void> => {
  const body = CreateProductionInstructionBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid input", details: body.error }); return; }

  const d = body.data;
  let bomSnapshot: any[] = [];
  let bomVersion = d.instructionNo + "-v1";

  if (d.productId) {
    const [product] = await db.select().from(productsTable).where(eq(productsTable.id, d.productId));
    if (product) {
      const bom = (product.bom as any[]) ?? [];
      const materialIds = bom.map((item: any) => item.materialId).filter(Boolean);
      let materialsMap: Record<number, any> = {};
      if (materialIds.length > 0) {
        const mats = await db.select().from(materialsTable);
        mats.forEach((m) => { materialsMap[m.id] = m; });
      }
      bomSnapshot = bom.map((item: any) => {
        const mat = materialsMap[item.materialId] ?? {};
        return {
          materialId: item.materialId,
          materialCode: mat.code ?? "",
          materialName: mat.name ?? "",
          quantity: Number(item.quantity),
          scrapRate: Number(item.scrapRate ?? 0),
        };
      });
      bomVersion = `${product.sku}-v${Date.now()}`;
    }
  }

  const [row] = await db.insert(productionInstructionsTable).values({
    instructionNo: d.instructionNo,
    productionOrderNo: d.productionOrderNo ?? null,
    customerOrderNo: d.customerOrderNo ?? null,
    productId: d.productId ?? null,
    internalProductCode: d.internalProductCode ?? null,
    customerProductCode: d.customerProductCode ?? null,
    productName: d.productName,
    machineId: d.machineId ?? null,
    moldId: d.moldId ?? null,
    bomSnapshot,
    bomVersion,
    standardCycleTime: d.standardCycleTime != null ? String(d.standardCycleTime) : null,
    plannedQty: d.plannedQty,
    plannedStartDate: d.plannedStartDate ? new Date(d.plannedStartDate) : null,
    plannedEndDate: d.plannedEndDate ? new Date(d.plannedEndDate) : null,
    shift: d.shift ?? null,
    operator: d.operator ?? null,
    materialType: d.materialType,
    status: d.status ?? "draft",
    notes: d.notes ?? null,
  }).returning();

  res.status(201).json(mapPI(row));
});

router.get("/production-instructions/:id", async (req, res): Promise<void> => {
  const p = GetProductionInstructionParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(productionInstructionsTable).where(eq(productionInstructionsTable.id, p.data.id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapPI(row));
});

router.patch("/production-instructions/:id", async (req, res): Promise<void> => {
  const p = UpdateProductionInstructionParams.safeParse(req.params);
  const body = UpdateProductionInstructionBody.safeParse(req.body);
  if (!p.success || !body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const d = body.data;
  const [row] = await db.update(productionInstructionsTable).set({
    productionOrderNo: d.productionOrderNo ?? null,
    customerOrderNo: d.customerOrderNo ?? null,
    productId: d.productId ?? null,
    internalProductCode: d.internalProductCode ?? null,
    customerProductCode: d.customerProductCode ?? null,
    productName: d.productName,
    machineId: d.machineId ?? null,
    moldId: d.moldId ?? null,
    standardCycleTime: d.standardCycleTime != null ? String(d.standardCycleTime) : null,
    plannedQty: d.plannedQty,
    plannedStartDate: d.plannedStartDate ? new Date(d.plannedStartDate) : null,
    plannedEndDate: d.plannedEndDate ? new Date(d.plannedEndDate) : null,
    shift: d.shift ?? null,
    operator: d.operator ?? null,
    materialType: d.materialType,
    status: d.status ?? "draft",
    notes: d.notes ?? null,
  }).where(eq(productionInstructionsTable.id, p.data.id)).returning();

  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapPI(row));
});

router.delete("/production-instructions/:id", async (req, res): Promise<void> => {
  const p = DeleteProductionInstructionParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(productionInstructionsTable).where(eq(productionInstructionsTable.id, p.data.id));
  res.sendStatus(204);
});

router.post("/production-instructions/:id/release", async (req, res): Promise<void> => {
  const p = ReleaseProductionInstructionParams.safeParse(req.params);
  const body = ReleaseProductionInstructionBody.safeParse(req.body);
  if (!p.success || !body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const [target] = await db.select().from(productionInstructionsTable).where(eq(productionInstructionsTable.id, p.data.id));
  if (!target) { res.status(404).json({ error: "Not found" }); return; }
  if (target.status !== "draft") { res.status(400).json({ error: "Only draft can be released" }); return; }

  const [updated] = await db.update(productionInstructionsTable).set({
    status: "released",
    approvedBy: body.data.approvedBy,
    approvedAt: new Date(),
  }).where(eq(productionInstructionsTable.id, p.data.id)).returning();

  res.json(mapPI(updated));
});

export default router;
