import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, taskAssignmentsTable } from "@workspace/db";
import { CreateTaskAssignmentBody, UpdateTaskAssignmentBody } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

router.get("/task-assignments", async (req, res): Promise<void> => {
  const employeeId = req.query.employeeId ? parseInt(String(req.query.employeeId)) : undefined;
  let query = db.select().from(taskAssignmentsTable).$dynamic();
  if (employeeId) {
    query = query.where(eq(taskAssignmentsTable.employeeId, employeeId));
  }
  const rows = await query.orderBy(taskAssignmentsTable.createdAt);
  res.json(rows);
});

router.post("/task-assignments", async (req, res): Promise<void> => {
  const parsed = CreateTaskAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [row] = await db.insert(taskAssignmentsTable).values(parsed.data).returning();
  await writeAuditLog({
    username: "system",
    action: "create",
    moduleName: "taskAssignments",
    recordId: String(row!.id),
    newValue: row,
    req,
  });
  res.status(201).json(row);
});

router.patch("/task-assignments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const parsed = UpdateTaskAssignmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dữ liệu không hợp lệ" });
    return;
  }
  const [old] = await db
    .select()
    .from(taskAssignmentsTable)
    .where(eq(taskAssignmentsTable.id, id));
  const [row] = await db
    .update(taskAssignmentsTable)
    .set(parsed.data)
    .where(eq(taskAssignmentsTable.id, id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phân công" });
    return;
  }
  await writeAuditLog({
    username: "system",
    action: "update",
    moduleName: "taskAssignments",
    recordId: String(id),
    oldValue: old,
    newValue: row,
    req,
  });
  res.json(row);
});

router.delete("/task-assignments/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  const [old] = await db
    .select()
    .from(taskAssignmentsTable)
    .where(eq(taskAssignmentsTable.id, id));
  await db.delete(taskAssignmentsTable).where(eq(taskAssignmentsTable.id, id));
  await writeAuditLog({
    username: "system",
    action: "delete",
    moduleName: "taskAssignments",
    recordId: String(id),
    oldValue: old,
    req,
  });
  res.sendStatus(204);
});

export default router;
