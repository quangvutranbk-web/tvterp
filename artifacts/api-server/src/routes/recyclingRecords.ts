import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, recyclingRecordsTable } from "@workspace/db";
import {
  ListRecyclingRecordsResponse,
  ListRecyclingRecordsResponseItem,
  CreateRecyclingRecordBody,
  UpdateRecyclingRecordParams,
  UpdateRecyclingRecordBody,
  UpdateRecyclingRecordResponse,
  DeleteRecyclingRecordParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serialize(row: typeof recyclingRecordsTable.$inferSelect) {
  return {
    id: row.id,
    source: row.source,
    materialCode: row.materialCode,
    materialName: row.materialName,
    quantity: Number(row.quantity),
    reusable: row.reusable,
    recycledQty: Number(row.recycledQty),
    reuseRatio: Number(row.reuseRatio),
    productionOrderId: row.productionOrderId ?? null,
    recordDate: row.recordDate,
    notes: row.notes ?? null,
    createdAt: row.createdAt,
  };
}

router.get("/recycling-records", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(recyclingRecordsTable)
    .orderBy(recyclingRecordsTable.id);
  res.json(ListRecyclingRecordsResponse.parse(rows.map(serialize)));
});

router.post("/recycling-records", async (req, res): Promise<void> => {
  const parsed = CreateRecyclingRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(recyclingRecordsTable)
    .values({
      source: parsed.data.source,
      materialCode: parsed.data.materialCode,
      materialName: parsed.data.materialName,
      quantity: String(parsed.data.quantity),
      reusable: parsed.data.reusable,
      recycledQty: String(parsed.data.recycledQty),
      reuseRatio: String(parsed.data.reuseRatio),
      productionOrderId: parsed.data.productionOrderId ?? null,
      recordDate: new Date(parsed.data.recordDate),
      notes: parsed.data.notes ?? null,
    })
    .returning();
  res.status(201).json(ListRecyclingRecordsResponseItem.parse(serialize(row)));
});

router.put("/recycling-records/:id", async (req, res): Promise<void> => {
  const p = UpdateRecyclingRecordParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateRecyclingRecordBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(recyclingRecordsTable)
    .set({
      source: body.data.source,
      materialCode: body.data.materialCode,
      materialName: body.data.materialName,
      quantity: String(body.data.quantity),
      reusable: body.data.reusable,
      recycledQty: String(body.data.recycledQty),
      reuseRatio: String(body.data.reuseRatio),
      productionOrderId: body.data.productionOrderId ?? null,
      recordDate: new Date(body.data.recordDate),
      notes: body.data.notes ?? null,
    })
    .where(eq(recyclingRecordsTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy bản ghi tái chế" });
    return;
  }
  res.json(UpdateRecyclingRecordResponse.parse(serialize(row)));
});

router.delete("/recycling-records/:id", async (req, res): Promise<void> => {
  const p = DeleteRecyclingRecordParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(recyclingRecordsTable).where(eq(recyclingRecordsTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
