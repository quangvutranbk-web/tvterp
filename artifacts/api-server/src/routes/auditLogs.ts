import { Router, type IRouter } from "express";
import { and, eq, gte, lte, desc } from "drizzle-orm";
import { db, auditLogsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/audit-logs", async (req, res): Promise<void> => {
  const { userId, moduleName, action, from, to, limit } = req.query;

  const conditions = [];
  if (userId) conditions.push(eq(auditLogsTable.userId, parseInt(String(userId))));
  if (moduleName) conditions.push(eq(auditLogsTable.moduleName, String(moduleName)));
  if (action) conditions.push(eq(auditLogsTable.action, String(action)));
  if (from) conditions.push(gte(auditLogsTable.createdAt, new Date(String(from))));
  if (to) conditions.push(lte(auditLogsTable.createdAt, new Date(String(to))));

  const rows = await db
    .select()
    .from(auditLogsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(limit ? parseInt(String(limit)) : 200);

  res.json(rows);
});

export default router;
