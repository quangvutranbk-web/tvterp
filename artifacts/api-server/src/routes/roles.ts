import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, rolesTable } from "@workspace/db";
import { CreateRoleBody, UpdateRoleBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/roles", async (_req, res): Promise<void> => {
  const rows = await db.select().from(rolesTable).orderBy(rolesTable.createdAt);
  res.json(rows);
});

router.post("/roles", async (req, res): Promise<void> => {
  const parsed = CreateRoleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [row] = await db.insert(rolesTable).values(parsed.data).returning();
  await writeAuditLog({
    username: "system",
    action: "create",
    moduleName: "roles",
    recordId: String(row!.id),
    newValue: row,
    req,
  });
  res.status(201).json(row);
});

router.patch("/roles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdateRoleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db.select().from(rolesTable).where(eq(rolesTable.id, id));
  const [row] = await db
    .update(rolesTable)
    .set(parsed.data)
    .where(eq(rolesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy vai trò" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "update",
    moduleName: "roles",
    recordId: String(id),
    oldValue: old,
    newValue: row,
    req,
  });
  res.json(row);
});

router.delete("/roles/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db.select().from(rolesTable).where(eq(rolesTable.id, id));
  await db.delete(rolesTable).where(eq(rolesTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "roles",
    recordId: String(id),
    oldValue: old,
    req,
  });
  res.sendStatus(204);
});

export default router;
