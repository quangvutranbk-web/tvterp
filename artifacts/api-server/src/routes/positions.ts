import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, positionsTable } from "@workspace/db";
import { CreatePositionBody, UpdatePositionBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/positions", async (_req, res): Promise<void> => {
  const rows = await db.select().from(positionsTable).orderBy(positionsTable.title);
  res.json(rows);
});

router.post("/positions", async (req, res): Promise<void> => {
  const parsed = CreatePositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [row] = await db.insert(positionsTable).values(parsed.data).returning();
  await writeAuditLog({
    username: "system",
    action: "create",
    moduleName: "positions",
    recordId: String(row!.id),
    newValue: row,
    req,
  });
  res.status(201).json(row);
});

router.patch("/positions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdatePositionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db.select().from(positionsTable).where(eq(positionsTable.id, id));
  const [row] = await db
    .update(positionsTable)
    .set(parsed.data)
    .where(eq(positionsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy chức vụ" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "update",
    moduleName: "positions",
    recordId: String(id),
    oldValue: old,
    newValue: row,
    req,
  });
  res.json(row);
});

router.delete("/positions/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db.select().from(positionsTable).where(eq(positionsTable.id, id));
  await db.delete(positionsTable).where(eq(positionsTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "positions",
    recordId: String(id),
    oldValue: old,
    req,
  });
  res.sendStatus(204);
});

export default router;
