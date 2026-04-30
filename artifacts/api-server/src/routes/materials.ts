import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, materialsTable } from "@workspace/db";
import {
  CreateMaterialBody,
  UpdateMaterialParams,
  UpdateMaterialBody,
  DeleteMaterialParams,
  ListMaterialsResponse,
  ListMaterialsResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

function serialize(row: typeof materialsTable.$inferSelect) {
  return {
    ...row,
    stockQty: Number(row.stockQty),
    unitPrice: Number(row.unitPrice),
    reorderLevel: Number(row.reorderLevel),
  };
}

router.get("/materials", async (_req, res): Promise<void> => {
  const rows = await db.select().from(materialsTable).orderBy(materialsTable.id);
  res.json(ListMaterialsResponse.parse(rows.map(serialize)));
});

router.post("/materials", async (req, res): Promise<void> => {
  const parsed = CreateMaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(materialsTable)
    .values({
      ...parsed.data,
      stockQty: String(parsed.data.stockQty),
      unitPrice: String(parsed.data.unitPrice),
      reorderLevel: String(parsed.data.reorderLevel),
    })
    .returning();
  res.status(201).json(ListMaterialsResponseItem.parse(serialize(row)));
});

router.patch("/materials/:id", async (req, res): Promise<void> => {
  const params = UpdateMaterialParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMaterialBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(materialsTable)
    .set({
      ...body.data,
      stockQty: String(body.data.stockQty),
      unitPrice: String(body.data.unitPrice),
      reorderLevel: String(body.data.reorderLevel),
    })
    .where(eq(materialsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy nguyên liệu" });
    return;
  }
  res.json(ListMaterialsResponseItem.parse(serialize(row)));
});

router.delete("/materials/:id", async (req, res): Promise<void> => {
  const params = DeleteMaterialParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(materialsTable).where(eq(materialsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
