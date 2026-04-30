import { Router } from "express";
import { db } from "@workspace/db";
import { downtimeRecordsTable } from "@workspace/db/schema";
import { eq, gte, lte, and } from "drizzle-orm";

const router = Router();

function calcDuration(startTime: Date, endTime: Date | null): string | null {
  if (!endTime) return null;
  const ms = endTime.getTime() - startTime.getTime();
  return String(Math.round(ms / 1000 / 60));
}

router.get("/", async (req, res) => {
  const { machineId, status, dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions = [];
  if (machineId) conditions.push(eq(downtimeRecordsTable.machineId, Number(machineId)));
  if (status) conditions.push(eq(downtimeRecordsTable.status, status));
  if (dateFrom) conditions.push(gte(downtimeRecordsTable.startTime, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(downtimeRecordsTable.startTime, new Date(dateTo)));
  const rows = await db
    .select()
    .from(downtimeRecordsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(downtimeRecordsTable.startTime);
  res.json(rows);
});

router.get("/dashboard", async (req, res) => {
  const { dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions = [];
  if (dateFrom) conditions.push(gte(downtimeRecordsTable.startTime, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(downtimeRecordsTable.startTime, new Date(dateTo)));
  const rows = await db
    .select()
    .from(downtimeRecordsTable)
    .where(conditions.length ? and(...conditions) : undefined);

  const totalDowntimeMinutes = rows.reduce(
    (s, r) => s + parseFloat(r.durationMinutes ?? "0"),
    0
  );
  const openCount = rows.filter((r) => r.status === "open").length;

  // by type
  const typeMap: Record<string, { type: string; minutes: number; count: number }> = {};
  rows.forEach((r) => {
    if (!typeMap[r.downtimeType]) typeMap[r.downtimeType] = { type: r.downtimeType, minutes: 0, count: 0 };
    typeMap[r.downtimeType].minutes += parseFloat(r.durationMinutes ?? "0");
    typeMap[r.downtimeType].count += 1;
  });

  // by machine
  const machineMap: Record<string, { machineId: number | null; minutes: number; count: number }> = {};
  rows.forEach((r) => {
    const key = String(r.machineId ?? "N/A");
    if (!machineMap[key]) machineMap[key] = { machineId: r.machineId, minutes: 0, count: 0 };
    machineMap[key].minutes += parseFloat(r.durationMinutes ?? "0");
    machineMap[key].count += 1;
  });

  // top5 reasons
  const reasonMap: Record<string, { reason: string; count: number }> = {};
  rows.forEach((r) => {
    const key = r.reason ?? "Không rõ";
    if (!reasonMap[key]) reasonMap[key] = { reason: key, count: 0 };
    reasonMap[key].count += 1;
  });
  const top5Reasons = Object.values(reasonMap)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  res.json({
    totalDowntimeMinutes: Math.round(totalDowntimeMinutes),
    byType: Object.values(typeMap).sort((a, b) => b.minutes - a.minutes),
    byMachine: Object.values(machineMap).sort((a, b) => b.minutes - a.minutes),
    openCount,
    top5Reasons,
  });
});

router.post("/", async (req, res) => {
  const body = req.body;
  const startTime = new Date(body.startTime);
  const endTime = body.endTime ? new Date(body.endTime) : null;
  const durationMinutes = calcDuration(startTime, endTime);
  const [row] = await db
    .insert(downtimeRecordsTable)
    .values({
      ...body,
      startTime,
      endTime,
      durationMinutes,
    })
    .returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const body = req.body;
  const startTime = new Date(body.startTime);
  const endTime = body.endTime ? new Date(body.endTime) : null;
  const durationMinutes = calcDuration(startTime, endTime);
  const [row] = await db
    .update(downtimeRecordsTable)
    .set({ ...body, startTime, endTime, durationMinutes })
    .where(eq(downtimeRecordsTable.id, Number(req.params.id)))
    .returning();
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  await db.delete(downtimeRecordsTable).where(eq(downtimeRecordsTable.id, Number(req.params.id)));
  res.status(204).send();
});

export default router;
