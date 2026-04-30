import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const equipmentAssetsTable = pgTable("equipment_assets", {
  id: serial("id").primaryKey(),
  assetCode: text("asset_code").notNull().unique(),
  assetName: text("asset_name").notNull(),
  category: text("category").notNull().default("other"),
  model: text("model"),
  serialNumber: text("serial_number"),
  manufacturer: text("manufacturer"),
  location: text("location"),
  status: text("status").notNull().default("idle"),
  purchaseDate: timestamp("purchase_date", { withTimezone: true }),
  maintenanceCycleDays: integer("maintenance_cycle_days").default(90),
  lastMaintenanceDate: timestamp("last_maintenance_date", { withTimezone: true }),
  nextMaintenanceDate: timestamp("next_maintenance_date", { withTimezone: true }),
  qrCode: text("qr_code"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const assetScanLogsTable = pgTable("asset_scan_logs", {
  id: serial("id").primaryKey(),
  assetCode: text("asset_code").notNull(),
  scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
  scannedBy: text("scanned_by"),
  action: text("action").notNull().default("view"),
  note: text("note"),
});

export type EquipmentAsset = typeof equipmentAssetsTable.$inferSelect;
export type AssetScanLog = typeof assetScanLogsTable.$inferSelect;
