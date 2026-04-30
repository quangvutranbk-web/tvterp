import { Router } from "express";

import { db, productivityRecordsTable, machinesTable } from "@workspace/db";
import { and, gte, lte, eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { machineId, dateFrom, dateTo } = req.query as Record<string, string>;

  const conditions: ReturnType<typeof eq>[] = [];
  if (machineId) conditions.push(eq(productivityRecordsTable.machineId, Number(machineId)));
  if (dateFrom) conditions.push(gte(productivityRecordsTable.startTime, new Date(dateFrom)));
  if (dateTo) conditions.push(lte(productivityRecordsTable.startTime, new Date(dateTo)));

  const records = await db
    .select()
    .from(productivityRecordsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const machines = await db.select().from(machinesTable);
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  // Group by machineId and compute KPI
  const grouped: Record<number, typeof records> = {};
  for (const r of records) {
    if (!r.machineId) continue;
    if (!grouped[r.machineId]) grouped[r.machineId] = [];
    grouped[r.machineId].push(r);
  }

  const kpiList = Object.entries(grouped).map(([mId, recs]) => {
    const machine = machineMap[Number(mId)];
    const plannedQty = recs.reduce((s, r) => s + r.plannedQty, 0);
    const actualOkQty = recs.reduce((s, r) => s + r.actualOkQty, 0);
    const actualNgQty = recs.reduce((s, r) => s + r.actualNgQty, 0);
    const runningTimeMins = recs.reduce((s, r) => s + Number(r.runningTimeMins ?? 0), 0);
    const downtimeMins = recs.reduce((s, r) => s + Number(r.downtimeMins ?? 0), 0);
    const setupTimeMins = recs.reduce((s, r) => s + Number(r.setupTimeMins ?? 0), 0);
    const moldChangeTimeMins = recs.reduce((s, r) => s + Number(r.moldChangeTimeMins ?? 0), 0);

    // OEE calculation
    const totalPlannedMins = runningTimeMins + downtimeMins + setupTimeMins + moldChangeTimeMins || 1;
    const availability = runningTimeMins > 0 ? ((runningTimeMins - downtimeMins) / runningTimeMins) * 100 : 0;

    const avgStdCycle = recs.find((r) => r.standardCycleTime)?.standardCycleTime;
    const avgActualCycle = recs.find((r) => r.actualCycleTime)?.actualCycleTime;
    const performance =
      avgStdCycle && avgActualCycle && Number(avgActualCycle) > 0
        ? Math.min((Number(avgStdCycle) / Number(avgActualCycle)) * 100, 100)
        : runningTimeMins > 0 && plannedQty > 0
        ? Math.min((actualOkQty / plannedQty) * 100, 100)
        : 0;

    const totalProduced = actualOkQty + actualNgQty;
    const qualityRate = totalProduced > 0 ? (actualOkQty / totalProduced) * 100 : 100;
    const oeeScore = (availability / 100) * (performance / 100) * (qualityRate / 100) * 100;

    const planCompletionPct = plannedQty > 0 ? (actualOkQty / plannedQty) * 100 : 0;
    let planStatus = "on_track";
    if (planCompletionPct < 80) planStatus = "behind";
    else if (planCompletionPct > 105) planStatus = "ahead";

    return {
      machineId: Number(mId),
      machineName: machine?.name ?? `Máy #${mId}`,
      plannedQty,
      actualOkQty,
      actualNgQty,
      runningTimeMins: Math.round(runningTimeMins),
      downtimeMins: Math.round(downtimeMins),
      setupTimeMins: Math.round(setupTimeMins),
      moldChangeTimeMins: Math.round(moldChangeTimeMins),
      standardCycleTime: avgStdCycle ? Number(avgStdCycle) : null,
      actualCycleTime: avgActualCycle ? Number(avgActualCycle) : null,
      oeeScore: Math.round(oeeScore * 10) / 10,
      availability: Math.round(availability * 10) / 10,
      performance: Math.round(performance * 10) / 10,
      qualityRate: Math.round(qualityRate * 10) / 10,
      planCompletionPct: Math.round(planCompletionPct * 10) / 10,
      planStatus,
      delayReason: planStatus === "behind" ? "Chưa đạt kế hoạch sản lượng" : null,
      responsibleShift: recs[recs.length - 1]?.shift ?? null,
    };
  });

  res.json(kpiList);
});

export default router;
