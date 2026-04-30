import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, maintenanceLogsTable, machinesTable, moldsTable } from "@workspace/db";
import {
  CreateMaintenanceLogBody,
  GetMaintenanceLogParams,
  UpdateMaintenanceLogParams,
  UpdateMaintenanceLogBody,
  DeleteMaintenanceLogParams,
  ListMaintenanceLogsResponse,
  GetMaintenanceLogResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function buildLog(id: number) {
  const [row] = await db
    .select({
      id: maintenanceLogsTable.id,
      planId: maintenanceLogsTable.planId,
      machineId: maintenanceLogsTable.machineId,
      machineCode: machinesTable.code,
      machineName: machinesTable.name,
      moldId: maintenanceLogsTable.moldId,
      moldCode: moldsTable.code,
      type: maintenanceLogsTable.type,
      title: maintenanceLogsTable.title,
      description: maintenanceLogsTable.description,
      performedBy: maintenanceLogsTable.performedBy,
      downtimeHours: maintenanceLogsTable.downtimeHours,
      status: maintenanceLogsTable.status,
      scheduledDate: maintenanceLogsTable.scheduledDate,
      completedDate: maintenanceLogsTable.completedDate,
      createdAt: maintenanceLogsTable.createdAt,
    })
    .from(maintenanceLogsTable)
    .leftJoin(machinesTable, eq(maintenanceLogsTable.machineId, machinesTable.id))
    .leftJoin(moldsTable, eq(maintenanceLogsTable.moldId, moldsTable.id))
    .where(eq(maintenanceLogsTable.id, id));
  if (!row) return null;
  return GetMaintenanceLogResponse.parse({
    ...row,
    scheduledDate: row.scheduledDate?.toISOString() ?? null,
    completedDate: row.completedDate?.toISOString() ?? null,
  });
}

router.get("/maintenance-logs", async (req, res) => {
  const rows = await db.select({ id: maintenanceLogsTable.id }).from(maintenanceLogsTable).orderBy(maintenanceLogsTable.id);
  const results = (await Promise.all(rows.map((r) => buildLog(r.id)))).filter(Boolean);
  res.json(ListMaintenanceLogsResponse.parse(results));
});

router.post("/maintenance-logs", async (req, res) => {
  const body = CreateMaintenanceLogBody.parse(req.body);
  const [row] = await db.insert(maintenanceLogsTable).values({
    machineId: body.machineId ?? null,
    moldId: body.moldId ?? null,
    type: body.type,
    title: body.title,
    description: body.description ?? null,
    performedBy: body.performedBy ?? null,
    downtimeHours: body.downtimeHours ?? 0,
    status: body.status,
    scheduledDate: body.scheduledDate ? new Date(body.scheduledDate) : null,
    completedDate: body.completedDate ? new Date(body.completedDate) : null,
  }).returning();
  const result = await buildLog(row.id);
  res.status(201).json(result);
});

router.get("/maintenance-logs/:id", async (req, res): Promise<void> => {
  const { id } = GetMaintenanceLogParams.parse({ id: Number(req.params.id) });
  const result = await buildLog(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.put("/maintenance-logs/:id", async (req, res): Promise<void> => {
  const { id } = UpdateMaintenanceLogParams.parse({ id: Number(req.params.id) });
  const body = UpdateMaintenanceLogBody.parse(req.body);
  await db.update(maintenanceLogsTable).set({
    machineId: body.machineId ?? null,
    moldId: body.moldId ?? null,
    type: body.type,
    title: body.title,
    description: body.description ?? null,
    performedBy: body.performedBy ?? null,
    downtimeHours: body.downtimeHours ?? 0,
    status: body.status,
    scheduledDate: body.scheduledDate ? new Date(body.scheduledDate) : null,
    completedDate: body.completedDate ? new Date(body.completedDate) : null,
  }).where(eq(maintenanceLogsTable.id, id));
  const result = await buildLog(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.delete("/maintenance-logs/:id", async (req, res) => {
  const { id } = DeleteMaintenanceLogParams.parse({ id: Number(req.params.id) });
  await db.delete(maintenanceLogsTable).where(eq(maintenanceLogsTable.id, id));
  res.status(204).send();
});

export default router;
