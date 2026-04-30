import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db, scrapMaterialsTable } from "@workspace/db";
import {
  ListScrapMaterialsQueryParams,
  CreateScrapMaterialBody,
  UpdateScrapMaterialParams,
  UpdateScrapMaterialBody,
  DeleteScrapMaterialParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapSM(row: any) {
  return {
    id: row.id,
    lotNo: row.lotNo,
    sourceType: row.sourceType,
    productId: row.productId ?? null,
    materialCode: row.materialCode ?? null,
    color: row.color ?? null,
    weightKg: Number(row.weightKg),
    productionOrderNo: row.productionOrderNo ?? null,
    machineId: row.machineId ?? null,
    reusable: row.reusable,
    recycleStatus: row.recycleStatus,
    notes: row.notes ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

router.get("/scrap-materials", async (req, res): Promise<void> => {
  const q = ListScrapMaterialsQueryParams.safeParse(req.query);
  if (!q.success) { res.status(400).json({ error: "Invalid query" }); return; }

  const conditions: SQL[] = [];
  if (q.data.recycleStatus) conditions.push(eq(scrapMaterialsTable.recycleStatus, q.data.recycleStatus));
  if (q.data.sourceType) conditions.push(eq(scrapMaterialsTable.sourceType, q.data.sourceType));

  const rows = await db
    .select()
    .from(scrapMaterialsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(scrapMaterialsTable.createdAt);

  res.json(rows.map(mapSM));
});

router.post("/scrap-materials", async (req, res): Promise<void> => {
  const body = CreateScrapMaterialBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Invalid input", details: body.error }); return; }

  const d = body.data;
  const [row] = await db.insert(scrapMaterialsTable).values({
    lotNo: d.lotNo,
    sourceType: d.sourceType,
    productId: d.productId ?? null,
    materialCode: d.materialCode ?? null,
    color: d.color ?? null,
    weightKg: String(d.weightKg),
    productionOrderNo: d.productionOrderNo ?? null,
    machineId: d.machineId ?? null,
    reusable: d.reusable,
    recycleStatus: d.recycleStatus,
    notes: d.notes ?? null,
  }).returning();

  res.status(201).json(mapSM(row));
});

router.patch("/scrap-materials/:id", async (req, res): Promise<void> => {
  const p = UpdateScrapMaterialParams.safeParse(req.params);
  const body = UpdateScrapMaterialBody.safeParse(req.body);
  if (!p.success || !body.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const d = body.data;
  const [row] = await db.update(scrapMaterialsTable).set({
    sourceType: d.sourceType,
    productId: d.productId ?? null,
    materialCode: d.materialCode ?? null,
    color: d.color ?? null,
    weightKg: String(d.weightKg),
    productionOrderNo: d.productionOrderNo ?? null,
    machineId: d.machineId ?? null,
    reusable: d.reusable,
    recycleStatus: d.recycleStatus,
    notes: d.notes ?? null,
  }).where(eq(scrapMaterialsTable.id, p.data.id)).returning();

  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapSM(row));
});

router.delete("/scrap-materials/:id", async (req, res): Promise<void> => {
  const p = DeleteScrapMaterialParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(scrapMaterialsTable).where(eq(scrapMaterialsTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
