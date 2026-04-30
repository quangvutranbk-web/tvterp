import { Router, type IRouter } from "express";
import { eq, and, type SQL } from "drizzle-orm";
import { db, materialFeedingsTable } from "@workspace/db";
import {
  ListMaterialFeedingsQueryParams,
  ListMaterialFeedingsResponse,
  CreateMaterialFeedingBody,
  UpdateMaterialFeedingParams,
  UpdateMaterialFeedingBody,
  UpdateMaterialFeedingResponse,
  DeleteMaterialFeedingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function buildItem(r: typeof materialFeedingsTable.$inferSelect) {
  return {
    id: r.id,
    feedingNo: r.feedingNo,
    productionOrderId: r.productionOrderId,
    productionOrderNo: r.productionOrderNo,
    materialLotNo: r.materialLotNo,
    materialCode: r.materialCode,
    quantityIssued: Number(r.quantityIssued),
    issuedBy: r.issuedBy,
    issuedAt: r.issuedAt,
    receivedBy: r.receivedBy,
    status: r.status,
    notes: r.notes,
    createdAt: r.createdAt,
  };
}

router.get("/material-feedings", async (req, res): Promise<void> => {
  const q = ListMaterialFeedingsQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.productionOrderId) {
    conds.push(eq(materialFeedingsTable.productionOrderId, q.data.productionOrderId));
  }
  if (q.data.status) {
    conds.push(eq(materialFeedingsTable.status, q.data.status));
  }
  const rows = await db
    .select()
    .from(materialFeedingsTable)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(materialFeedingsTable.id);
  res.json(ListMaterialFeedingsResponse.parse(rows.map(buildItem)));
});

router.post("/material-feedings", async (req, res): Promise<void> => {
  const parsed = CreateMaterialFeedingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(materialFeedingsTable)
    .values({
      feedingNo: parsed.data.feedingNo,
      productionOrderId: parsed.data.productionOrderId ?? null,
      productionOrderNo: parsed.data.productionOrderNo ?? null,
      materialLotNo: parsed.data.materialLotNo ?? null,
      materialCode: parsed.data.materialCode,
      quantityIssued: String(parsed.data.quantityIssued),
      issuedBy: parsed.data.issuedBy ?? null,
      issuedAt: parsed.data.issuedAt ? new Date(parsed.data.issuedAt) : null,
      receivedBy: parsed.data.receivedBy ?? null,
      status: parsed.data.status,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(buildItem(row));
});

router.patch("/material-feedings/:id", async (req, res): Promise<void> => {
  const p = UpdateMaterialFeedingParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateMaterialFeedingBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(materialFeedingsTable)
    .set({
      feedingNo: body.data.feedingNo,
      productionOrderId: body.data.productionOrderId ?? null,
      productionOrderNo: body.data.productionOrderNo ?? null,
      materialLotNo: body.data.materialLotNo ?? null,
      materialCode: body.data.materialCode,
      quantityIssued: String(body.data.quantityIssued),
      issuedBy: body.data.issuedBy ?? null,
      issuedAt: body.data.issuedAt ? new Date(body.data.issuedAt) : null,
      receivedBy: body.data.receivedBy ?? null,
      status: body.data.status,
      notes: body.data.notes ?? null,
    })
    .where(eq(materialFeedingsTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phiếu cấp liệu" });
    return;
  }
  res.json(UpdateMaterialFeedingResponse.parse(buildItem(row)));
});

router.delete("/material-feedings/:id", async (req, res): Promise<void> => {
  const p = DeleteMaterialFeedingParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(materialFeedingsTable).where(eq(materialFeedingsTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
