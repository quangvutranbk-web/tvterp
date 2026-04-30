import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, workersTable } from "@workspace/db";
import {
  CreateWorkerBody,
  UpdateWorkerParams,
  UpdateWorkerBody,
  DeleteWorkerParams,
  ListWorkersResponse,
  ListWorkersResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/workers", async (_req, res): Promise<void> => {
  const rows = await db.select().from(workersTable).orderBy(workersTable.id);
  res.json(ListWorkersResponse.parse(rows));
});

router.post("/workers", async (req, res): Promise<void> => {
  const parsed = CreateWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(workersTable).values(parsed.data).returning();
  res.status(201).json(ListWorkersResponseItem.parse(row));
});

router.patch("/workers/:id", async (req, res): Promise<void> => {
  const params = UpdateWorkerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateWorkerBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(workersTable)
    .set(body.data)
    .where(eq(workersTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy công nhân" });
    return;
  }
  res.json(ListWorkersResponseItem.parse(row));
});

router.delete("/workers/:id", async (req, res): Promise<void> => {
  const params = DeleteWorkerParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(workersTable).where(eq(workersTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
