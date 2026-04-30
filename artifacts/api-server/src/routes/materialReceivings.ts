import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, materialReceivingsTable } from "@workspace/db";
import {
  ListMaterialReceivingsQueryParams,
  ListMaterialReceivingsResponse,
  ListMaterialReceivingsResponseItem,
  CreateMaterialReceivingBody,
  UpdateMaterialReceivingParams,
  UpdateMaterialReceivingBody,
  UpdateMaterialReceivingResponse,
  DeleteMaterialReceivingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serialize(row: typeof materialReceivingsTable.$inferSelect) {
  return {
    id: row.id,
    materialId: row.materialId,
    materialCode: row.materialCode,
    qtyReceived: Number(row.qtyReceived),
    source: row.source,
    lot: row.lot ?? null,
    receivedDate: row.receivedDate,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
  };
}

router.get("/material-receivings", async (req, res): Promise<void> => {
  const q = ListMaterialReceivingsQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const rows = await db
    .select()
    .from(materialReceivingsTable)
    .where(q.data.materialId ? eq(materialReceivingsTable.materialId, q.data.materialId) : undefined)
    .orderBy(materialReceivingsTable.id);
  res.json(ListMaterialReceivingsResponse.parse(rows.map(serialize)));
});

router.post("/material-receivings", async (req, res): Promise<void> => {
  const parsed = CreateMaterialReceivingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(materialReceivingsTable)
    .values({
      materialId: parsed.data.materialId,
      materialCode: parsed.data.materialCode,
      qtyReceived: String(parsed.data.qtyReceived),
      source: parsed.data.source,
      lot: parsed.data.lot ?? null,
      receivedDate: new Date(parsed.data.receivedDate),
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(ListMaterialReceivingsResponseItem.parse(serialize(row)));
});

router.put("/material-receivings/:id", async (req, res): Promise<void> => {
  const p = UpdateMaterialReceivingParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateMaterialReceivingBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(materialReceivingsTable)
    .set({
      materialId: body.data.materialId,
      materialCode: body.data.materialCode,
      qtyReceived: String(body.data.qtyReceived),
      source: body.data.source,
      lot: body.data.lot ?? null,
      receivedDate: new Date(body.data.receivedDate),
      notes: body.data.notes ?? null,
    })
    .where(eq(materialReceivingsTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phiếu nhập" });
    return;
  }
  res.json(UpdateMaterialReceivingResponse.parse(serialize(row)));
});

router.delete("/material-receivings/:id", async (req, res): Promise<void> => {
  const p = DeleteMaterialReceivingParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(materialReceivingsTable).where(eq(materialReceivingsTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
