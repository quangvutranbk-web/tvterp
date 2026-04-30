import { Router } from "express";

import { db, moldMachineHistoryTable, moldsTable, machinesTable } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { moldId, machineId } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (moldId) conditions.push(eq(moldMachineHistoryTable.moldId, Number(moldId)));
  if (machineId) conditions.push(eq(moldMachineHistoryTable.machineId, Number(machineId)));

  const rows = await db
    .select()
    .from(moldMachineHistoryTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(moldMachineHistoryTable.updatedAt));

  res.json(rows);
});

router.post("/backup-suggestions", async (req, res): Promise<void> => {
  const { moldId, requiredTonnage } = req.body as { moldId: number; requiredTonnage?: number };

  const history = await db
    .select()
    .from(moldMachineHistoryTable)
    .where(eq(moldMachineHistoryTable.moldId, moldId))
    .orderBy(desc(moldMachineHistoryTable.lastRunDate));

  const machines = await db.select().from(machinesTable);
  const molds = await db.select().from(moldsTable);

  const mold = molds.find((m) => m.id === moldId);
  const moldName = mold?.name ?? `Khuôn #${moldId}`;

  // Build suggestions: prefer machines that already ran this mold
  const machinesRanBefore = history.map((h) => h.machineId);
  const availableMachines = machines.filter((m) => m.status !== "maintenance");

  type Suggestion = {
    machineId: number;
    machineName: string;
    tonnage: number | null;
    status: string;
    previousRuns: number;
    lastRunDate: string | null;
    successRate: number | null;
    averageCycleTime: number | null;
    reason: string;
    priority: number;
  };

  const suggestions: Suggestion[] = availableMachines
    .map((machine) => {
      const hist = history.find((h) => h.machineId === machine.id);
      const prevRuns = hist?.totalRuns ?? 0;
      const hasRunBefore = prevRuns > 0;
      const tonnageOk =
        !requiredTonnage || !machine.tonnage || Number(machine.tonnage) >= requiredTonnage;

      let priority = 0;
      let reason = "";
      if (hasRunBefore && tonnageOk) {
        priority = 1;
        reason = `Đã chạy khuôn này ${prevRuns} lần, tỷ lệ thành công ${hist?.successRate ?? "N/A"}%`;
      } else if (!hasRunBefore && tonnageOk) {
        priority = 2;
        reason = "Chưa chạy khuôn này nhưng tải trọng phù hợp";
      } else {
        priority = 3;
        reason = "Không khuyến nghị: tải trọng không phù hợp";
      }

      return {
        machineId: machine.id,
        machineName: machine.name,
        tonnage: machine.tonnage ? Number(machine.tonnage) : null,
        status: machine.status,
        previousRuns: prevRuns,
        lastRunDate: hist?.lastRunDate ?? null,
        successRate: hist?.successRate ? Number(hist.successRate) : null,
        averageCycleTime: hist?.averageCycleTime ? Number(hist.averageCycleTime) : null,
        reason,
        priority,
      };
    })
    .sort((a, b) => a.priority - b.priority);

  res.json({ moldId, moldName, suggestions });
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(moldMachineHistoryTable).values({
    moldId: body.moldId,
    machineId: body.machineId,
    productId: body.productId ?? null,
    lastRunDate: body.lastRunDate ?? null,
    totalRuns: body.totalRuns ?? 0,
    successRate: body.successRate?.toString() ?? null,
    averageCycleTime: body.averageCycleTime?.toString() ?? null,
    issueNote: body.issueNote ?? null,
  }).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const [row] = await db.update(moldMachineHistoryTable)
    .set({
      moldId: body.moldId,
      machineId: body.machineId,
      productId: body.productId ?? null,
      lastRunDate: body.lastRunDate ?? null,
      totalRuns: body.totalRuns ?? 0,
      successRate: body.successRate?.toString() ?? null,
      averageCycleTime: body.averageCycleTime?.toString() ?? null,
      issueNote: body.issueNote ?? null,
      updatedAt: new Date(),
    })
    .where(eq(moldMachineHistoryTable.id, id))
    .returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(moldMachineHistoryTable).where(eq(moldMachineHistoryTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
