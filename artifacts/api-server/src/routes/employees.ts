import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, employeesTable } from "@workspace/db";
import { CreateEmployeeBody, UpdateEmployeeBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/employees", async (_req, res): Promise<void> => {
  const rows = await db.select().from(employeesTable).orderBy(employeesTable.fullName);
  res.json(rows);
});

router.post("/employees", async (req, res): Promise<void> => {
  const parsed = CreateEmployeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [row] = await db.insert(employeesTable).values(parsed.data).returning();
  await writeAuditLog({
    username: "system",
    action: "create",
    moduleName: "employees",
    recordId: String(row!.id),
    newValue: row,
    req,
  });
  res.status(201).json(row);
});

router.patch("/employees/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdateEmployeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db.select().from(employeesTable).where(eq(employeesTable.id, id));
  const [row] = await db
    .update(employeesTable)
    .set(parsed.data)
    .where(eq(employeesTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy nhân viên" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "update",
    moduleName: "employees",
    recordId: String(id),
    oldValue: old,
    newValue: row,
    req,
  });
  res.json(row);
});

router.delete("/employees/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db.select().from(employeesTable).where(eq(employeesTable.id, id));
  await db.delete(employeesTable).where(eq(employeesTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "employees",
    recordId: String(id),
    oldValue: old,
    req,
  });
  res.sendStatus(204);
});

export default router;
