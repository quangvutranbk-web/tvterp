import { Router } from "express";
import { db } from "@workspace/db";
import { equipmentAssetsTable, assetScanLogsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";

const router = Router();

function generateQrCode(assetCode: string): string {
  // QR content is a URL path that the frontend can display
  return `ASSET:${assetCode}`;
}

function computeNextMaintenance(
  lastDate: Date | null,
  cycleDays: number | null
): Date | null {
  if (!lastDate || !cycleDays) return null;
  const d = new Date(lastDate);
  d.setDate(d.getDate() + cycleDays);
  return d;
}

router.get("/", async (req, res) => {
  const { category, status } = req.query as Record<string, string>;
  const conditions = [];
  if (category) conditions.push(eq(equipmentAssetsTable.category, category));
  if (status) conditions.push(eq(equipmentAssetsTable.status, status));
  const rows = await db
    .select()
    .from(equipmentAssetsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(equipmentAssetsTable.assetCode);
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const row = await db
    .select()
    .from(equipmentAssetsTable)
    .where(eq(equipmentAssetsTable.id, Number(req.params.id)))
    .then((r) => r[0]);
  if (!row) void res.status(404).json({ message: "Not found" });
  // also return scan logs
  const scanLogs = await db
    .select()
    .from(assetScanLogsTable)
    .where(eq(assetScanLogsTable.assetCode, row.assetCode))
    .orderBy(assetScanLogsTable.scannedAt);
  res.json({ ...row, scanLogs });
});

router.post("/", async (req, res) => {
  const body = req.body;
  const qrCode = generateQrCode(body.assetCode);
  const lastMaintDate = body.lastMaintenanceDate ? new Date(body.lastMaintenanceDate) : null;
  const nextMaintDate = computeNextMaintenance(lastMaintDate, body.maintenanceCycleDays ?? null);
  const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : null;
  const [row] = await db
    .insert(equipmentAssetsTable)
    .values({
      ...body,
      qrCode,
      purchaseDate,
      lastMaintenanceDate: lastMaintDate,
      nextMaintenanceDate: nextMaintDate,
    })
    .returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const body = req.body;
  const lastMaintDate = body.lastMaintenanceDate ? new Date(body.lastMaintenanceDate) : null;
  const nextMaintDate = computeNextMaintenance(lastMaintDate, body.maintenanceCycleDays ?? null);
  const purchaseDate = body.purchaseDate ? new Date(body.purchaseDate) : null;
  const existing = await db
    .select()
    .from(equipmentAssetsTable)
    .where(eq(equipmentAssetsTable.id, Number(req.params.id)))
    .then((r) => r[0]);
  if (!existing) void res.status(404).json({ message: "Not found" });
  const [row] = await db
    .update(equipmentAssetsTable)
    .set({
      ...body,
      purchaseDate,
      lastMaintenanceDate: lastMaintDate,
      nextMaintenanceDate: nextMaintDate,
    })
    .where(eq(equipmentAssetsTable.id, Number(req.params.id)))
    .returning();
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  await db
    .delete(equipmentAssetsTable)
    .where(eq(equipmentAssetsTable.id, Number(req.params.id)));
  res.status(204).send();
});

router.post("/:id/scan", async (req, res) => {
  const { scannedBy, action, note } = req.body;
  const asset = await db
    .select()
    .from(equipmentAssetsTable)
    .where(eq(equipmentAssetsTable.id, Number(req.params.id)))
    .then((r) => r[0]);
  if (!asset) void res.status(404).json({ message: "Not found" });
  await db.insert(assetScanLogsTable).values({
    assetCode: asset.assetCode,
    scannedBy: scannedBy ?? null,
    action: action ?? "view",
    note: note ?? null,
  });
  res.json(asset);
});

export default router;
