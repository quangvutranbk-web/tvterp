import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { CreateUserBody, UpdateUserBody, ResetUserPasswordBody } from "@workspace/api-zod";
import { makePasswordHash } from "./auth";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/users", async (req, res): Promise<void> => {
  const rows = await db
    .select({
      id: usersTable.id,
      username: usersTable.username,
      fullName: usersTable.fullName,
      role: usersTable.role,
      email: usersTable.email,
      phone: usersTable.phone,
      employeeId: usersTable.employeeId,
      departmentId: usersTable.departmentId,
      positionId: usersTable.positionId,
      roleId: usersTable.roleId,
      status: usersTable.status,
      lastLoginAt: usersTable.lastLoginAt,
      createdAt: usersTable.createdAt,
    })
    .from(usersTable)
    .orderBy(usersTable.createdAt);
  res.json(rows);
});

router.post("/users", async (req, res): Promise<void> => {
  const parsed = CreateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ", details: parsed.error });
    return;
  }
  const { password, ...rest } = parsed.data;
  const passwordHash = makePasswordHash(password);
  const [row] = await db
    .insert(usersTable)
    .values({ ...rest, passwordHash })
    .returning();
  const { passwordHash: _, ...safeRow } = row!;
  await writeAuditLog({
    username: req.body._auditUser ?? "system",
    action: "create",
    moduleName: "users",
    recordId: String(row!.id),
    newValue: safeRow,
    req,
  });
  res.status(201).json(safeRow);
});

router.patch("/users/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdateUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  const [row] = await db
    .update(usersTable)
    .set(parsed.data)
    .where(eq(usersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy người dùng" });
    return;
  }
  const { passwordHash: _, ...safeRow } = row;
  await writeAuditLog({
    username: req.body._auditUser ?? "system",
    action: "update",
    moduleName: "users",
    recordId: String(id),
    oldValue: old ? (({ passwordHash: __, ...r }) => r)(old) : undefined,
    newValue: safeRow,
    req,
  });
  res.json(safeRow);
});

router.delete("/users/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db.select().from(usersTable).where(eq(usersTable.id, id));
  await db.delete(usersTable).where(eq(usersTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "users",
    recordId: String(id),
    oldValue: old ? (({ passwordHash: _, ...r }) => r)(old) : undefined,
    req,
  });
  res.sendStatus(204);
});

router.post("/users/:id/lock", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [row] = await db
    .update(usersTable)
    .set({ status: "locked" })
    .where(eq(usersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy người dùng" });
    return;
  }
  const { passwordHash: _, ...safeRow } = row;
  await writeAuditLog({
    username: "system",
    action: "lock",
    moduleName: "users",
    recordId: String(id),
    req,
  });
  res.json(safeRow);
});

router.post("/users/:id/unlock", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [row] = await db
    .update(usersTable)
    .set({ status: "active" })
    .where(eq(usersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy người dùng" });
    return;
  }
  const { passwordHash: _, ...safeRow } = row;
  await writeAuditLog({
    username: "system",
    action: "unlock",
    moduleName: "users",
    recordId: String(id),
    req,
  });
  res.json(safeRow);
});

router.post("/users/:id/reset-password", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = ResetUserPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Mật khẩu không hợp lệ" });
    return;
  }
  const passwordHash = makePasswordHash(parsed.data.newPassword);
  const [row] = await db
    .update(usersTable)
    .set({ passwordHash })
    .where(eq(usersTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy người dùng" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "reset_password",
    moduleName: "users",
    recordId: String(id),
    req,
  });
  res.json({ ok: true });
});

export default router;
