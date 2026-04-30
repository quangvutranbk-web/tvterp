import { Router } from "express";
import { db } from "@workspace/db";
import { productivityRecordsTable } from "@workspace/db/schema";
import { eq, gte, lte, and, sql } from "drizzle-orm";

const router = Router();

// Calculate productivity fields
function calcProductivity(
  actualOkQty: number,
  actualNgQty: number,
  startTime: Date,
  endTime: Date,
  standardCycleTime: number | null,
  cavity: number
) {
  const totalQty = actualOkQty + actualNgQty;
  const runningMs = endTime.getTime() - startTime.getTime();
  const runningHours = runningMs / 1000 / 3600;
  const runningSeconds = runningMs / 1000;

  const productivityPerHour =
    runningHours > 0 ? Math.round(totalQty / runningHours) : 0;
  const productivityPerShift12h = Math.round(productivityPerHour * 12);
  const productivityPerDay24h = Math.round(productivityPerHour * 24);

  let efficiencyPercent: number | null = null;
  if (standardCycleTime && standardCycleTime > 0 && cavity > 0) {
    const theoreticalQty = (runningSeconds / standardCycleTime) * cavity;
    efficiencyPercent =
      theoreticalQty > 0
        ? Math.round((actualOkQty / theoreticalQty) * 10000) / 100
        : null;
  }

  return {
    productivityPerHour: String(productivityPerHour),
    productivityPerShift12h: String(productivityPerShift12h),
    productivityPerDay24h: String(productivityPerDay24h),
    efficiencyPercent: efficiencyPercent !== null ? String(efficiencyPercent) : null,
  };
}

router.get("/", async (req, res) => {
  const { machineId, shift, dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions = [];
  if (machineId) conditions.push(eq(productivityRecordsTable.machineId, Number(machineId)));
  if (shift) conditions.push(eq(productivityRecordsTable.shift, shift));
  if (dateFrom) conditions.push(gte(productivityRecordsTable.startTime, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(productivityRecordsTable.endTime, new Date(dateTo)));
  const rows = await db
    .select()
    .from(productivityRecordsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(productivityRecordsTable.startTime);
  res.json(rows);
});

router.get("/dashboard", async (req, res) => {
  const { dateFrom, dateTo } = req.query as Record<string, string>;
  const conditions = [];
  if (dateFrom) conditions.push(gte(productivityRecordsTable.startTime, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(productivityRecordsTable.endTime, new Date(dateTo)));
  const rows = await db
    .select()
    .from(productivityRecordsTable)
    .where(conditions.length ? and(...conditions) : undefined);

  const totalOkQty = rows.reduce((s, r) => s + r.actualOkQty, 0);
  const totalNgQty = rows.reduce((s, r) => s + r.actualNgQty, 0);
  const avgEfficiencyPercent =
    rows.length > 0
      ? rows.reduce((s, r) => s + parseFloat(r.efficiencyPercent ?? "0"), 0) / rows.length
      : 0;
  const avgProductivityPerHour =
    rows.length > 0
      ? rows.reduce((s, r) => s + parseFloat(r.productivityPerHour ?? "0"), 0) / rows.length
      : 0;

  // group by shift
  const shiftMap: Record<string, { shift: string; okQty: number; ngQty: number }> = {};
  rows.forEach((r) => {
    const key = r.shift ?? "Không rõ";
    if (!shiftMap[key]) shiftMap[key] = { shift: key, okQty: 0, ngQty: 0 };
    shiftMap[key].okQty += r.actualOkQty;
    shiftMap[key].ngQty += r.actualNgQty;
  });

  // group by machine
  const machineMap: Record<string, { machineId: number | null; okQty: number; ngQty: number }> = {};
  rows.forEach((r) => {
    const key = String(r.machineId ?? "N/A");
    if (!machineMap[key]) machineMap[key] = { machineId: r.machineId, okQty: 0, ngQty: 0 };
    machineMap[key].okQty += r.actualOkQty;
    machineMap[key].ngQty += r.actualNgQty;
  });

  // group by day
  const dayMap: Record<string, { date: string; okQty: number; ngQty: number }> = {};
  rows.forEach((r) => {
    const key = new Date(r.startTime).toISOString().slice(0, 10);
    if (!dayMap[key]) dayMap[key] = { date: key, okQty: 0, ngQty: 0 };
    dayMap[key].okQty += r.actualOkQty;
    dayMap[key].ngQty += r.actualNgQty;
  });

  res.json({
    totalOkQty,
    totalNgQty,
    avgEfficiencyPercent: Math.round(avgEfficiencyPercent * 100) / 100,
    avgProductivityPerHour: Math.round(avgProductivityPerHour * 100) / 100,
    byShift: Object.values(shiftMap),
    byMachine: Object.values(machineMap),
    byDay: Object.values(dayMap).sort((a, b) => a.date.localeCompare(b.date)),
  });
});

router.get("/:id", async (req, res) => {
  const row = await db
    .select()
    .from(productivityRecordsTable)
    .where(eq(productivityRecordsTable.id, Number(req.params.id)))
    .then((r) => r[0]);
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.post("/", async (req, res) => {
  const body = req.body;
  const startTime = new Date(body.startTime);
  const endTime = new Date(body.endTime);
  const calc = calcProductivity(
    body.actualOkQty,
    body.actualNgQty,
    startTime,
    endTime,
    body.standardCycleTime ?? null,
    body.cavity ?? 1
  );
  const [row] = await db
    .insert(productivityRecordsTable)
    .values({
      ...body,
      startTime,
      endTime,
      ...calc,
    })
    .returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const body = req.body;
  const startTime = new Date(body.startTime);
  const endTime = new Date(body.endTime);
  const calc = calcProductivity(
    body.actualOkQty,
    body.actualNgQty,
    startTime,
    endTime,
    body.standardCycleTime ?? null,
    body.cavity ?? 1
  );
  const [row] = await db
    .update(productivityRecordsTable)
    .set({ ...body, startTime, endTime, ...calc })
    .where(eq(productivityRecordsTable.id, Number(req.params.id)))
    .returning();
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  await db
    .delete(productivityRecordsTable)
    .where(eq(productivityRecordsTable.id, Number(req.params.id)));
  res.status(204).send();
});

export default router;
