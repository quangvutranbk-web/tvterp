import { db, auditLogsTable } from "@workspace/db";
import type { Request } from "express";

export async function writeAuditLog({
  userId,
  username,
  action,
  moduleName,
  recordId,
  oldValue,
  newValue,
  req,
}: {
  userId?: number | null;
  username: string;
  action: string;
  moduleName: string;
  recordId?: string | null;
  oldValue?: unknown;
  newValue?: unknown;
  req?: Request;
}) {
  try {
    await db.insert(auditLogsTable).values({
      userId: userId ?? null,
      username,
      action,
      moduleName,
      recordId: recordId ?? null,
      oldValue: oldValue != null ? JSON.stringify(oldValue) : null,
      newValue: newValue != null ? JSON.stringify(newValue) : null,
      ipAddress: req ? (req.ip ?? req.socket?.remoteAddress ?? null) : null,
      userAgent: req ? (req.headers["user-agent"] ?? null) : null,
    });
  } catch {
  }
}
