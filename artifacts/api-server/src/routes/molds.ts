import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, moldsTable } from "@workspace/db";
import {
  CreateMoldBody,
  UpdateMoldParams,
  UpdateMoldBody,
  DeleteMoldParams,
  ListMoldsResponse,
  ListMoldsResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/molds", async (_req, res): Promise<void> => {
  const rows = await db.select().from(moldsTable).orderBy(moldsTable.id);
  res.json(ListMoldsResponse.parse(rows));
});

router.post("/molds", async (req, res): Promise<void> => {
  const parsed = CreateMoldBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(moldsTable).values(parsed.data).returning();
  res.status(201).json(ListMoldsResponseItem.parse(row));
});

router.patch("/molds/:id", async (req, res): Promise<void> => {
  const params = UpdateMoldParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMoldBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(moldsTable)
    .set(body.data)
    .where(eq(moldsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy khuôn" });
    return;
  }
  res.json(ListMoldsResponseItem.parse(row));
});

router.delete("/molds/:id", async (req, res): Promise<void> => {
  const params = DeleteMoldParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(moldsTable).where(eq(moldsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
