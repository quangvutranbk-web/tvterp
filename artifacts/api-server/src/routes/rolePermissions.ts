import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, rolePermissionsTable } from "@workspace/db";
import { UpsertRolePermissionsBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/role-permissions/:roleId", async (req, res): Promise<void> => {
  const roleId = parseInt(req.params.roleId);
  const rows = await db
    .select()
    .from(rolePermissionsTable)
    .where(eq(rolePermissionsTable.roleId, roleId));
  res.json(rows);
});

router.put("/role-permissions/:roleId", async (req, res): Promise<void> => {
  const roleId = parseInt(req.params.roleId);
  const parsed = UpsertRolePermissionsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  await db
    .delete(rolePermissionsTable)
    .where(eq(rolePermissionsTable.roleId, roleId));
  if (parsed.data.permissions.length > 0) {
    await db
      .insert(rolePermissionsTable)
      .values(parsed.data.permissions.map((p) => ({ ...p, roleId })));
  }
  await writeAuditLog({
    username: "system",
    action: "update_permissions",
    moduleName: "rolePermissions",
    recordId: String(roleId),
    newValue: parsed.data.permissions,
    req,
  });
  res.json({ ok: true });
});

export default router;
