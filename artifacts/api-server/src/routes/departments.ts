import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, departmentsTable } from "@workspace/db";
import { CreateDepartmentBody, UpdateDepartmentBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/departments", async (_req, res): Promise<void> => {
  const rows = await db.select().from(departmentsTable).orderBy(departmentsTable.name);
  res.json(rows);
});

router.post("/departments", async (req, res): Promise<void> => {
  const parsed = CreateDepartmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [row] = await db.insert(departmentsTable).values(parsed.data).returning();
  await writeAuditLog({
    username: "system",
    action: "create",
    moduleName: "departments",
    recordId: String(row!.id),
    newValue: row,
    req,
  });
  res.status(201).json(row);
});

router.patch("/departments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdateDepartmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, id));
  const [row] = await db
    .update(departmentsTable)
    .set(parsed.data)
    .where(eq(departmentsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phòng ban" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "update",
    moduleName: "departments",
    recordId: String(id),
    oldValue: old,
    newValue: row,
    req,
  });
  res.json(row);
});

router.delete("/departments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db.select().from(departmentsTable).where(eq(departmentsTable.id, id));
  await db.delete(departmentsTable).where(eq(departmentsTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "departments",
    recordId: String(id),
    oldValue: old,
    req,
  });
  res.sendStatus(204);
});

export default router;
