import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { db, usersTable, sessionsTable } from "@workspace/db";
import { LoginBody, LoginResponse, GetMeResponse } from "@workspace/api-zod";
import { writeAuditLog } from "../lib/auditLogger";

const router: IRouter = Router();

const SESSION_COOKIE = "mes_sid";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7;

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export function makePasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = hashPassword(password, salt);
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = hashPassword(password, salt);
  return crypto.timingSafeEqual(Buffer.from(test, "hex"), Buffer.from(hash, "hex"));
}

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Thông tin đăng nhập không hợp lệ" });
    return;
  }
  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, parsed.data.username));
  if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
    await writeAuditLog({
      username: parsed.data.username,
      action: "login_failed",
      moduleName: "auth",
      req,
    });
    res.status(401).json({ error: "Sai tên đăng nhập hoặc mật khẩu" });
    return;
  }
  if (user.status === "locked") {
    res.status(403).json({ error: "Tài khoản đã bị khóa" });
    return;
  }
  const sessionId = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);
  await db.insert(sessionsTable).values({
    id: sessionId,
    userId: user.id,
    expiresAt,
  });
  await db
    .update(usersTable)
    .set({ lastLoginAt: new Date() })
    .where(eq(usersTable.id, user.id));
  await writeAuditLog({
    userId: user.id,
    username: user.username,
    action: "login",
    moduleName: "auth",
    req,
  });
  res.cookie(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
  res.json(
    LoginResponse.parse({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    }),
  );
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  const sid = req.cookies?.[SESSION_COOKIE];
  if (sid) {
    const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sid));
    if (session) {
      const [user] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, session.userId));
      if (user) {
        await writeAuditLog({
          userId: user.id,
          username: user.username,
          action: "logout",
          moduleName: "auth",
          req,
        });
      }
    }
    await db.delete(sessionsTable).where(eq(sessionsTable.id, sid));
  }
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  res.sendStatus(204);
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const sid = req.cookies?.[SESSION_COOKIE];
  if (!sid) {
    res.status(401).json({ error: "Chưa đăng nhập" });
    return;
  }
  const [session] = await db.select().from(sessionsTable).where(eq(sessionsTable.id, sid));
  if (!session || session.expiresAt < new Date()) {
    res.status(401).json({ error: "Phiên đã hết hạn" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, session.userId));
  if (!user) {
    res.status(401).json({ error: "Người dùng không tồn tại" });
    return;
  }
  res.json(
    GetMeResponse.parse({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      role: user.role,
    }),
  );
});

export default router;
