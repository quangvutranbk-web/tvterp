import { pgTable, serial, text, integer, numeric, timestamp, date } from "drizzle-orm/pg-core";

export const machinesTable = pgTable("machines", {
  // ─── Identity ──────────────────────────────────────────────────────────────
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),           // machineShortCode (M160-01)
  name: text("name").notNull(),                    // machineName
  assetCode: text("asset_code"),                   // Mã tài sản (TVT-001)
  machineType: text("machine_type").notNull().default("Máy ép nhựa"),
  brand: text("brand"),
  model: text("model"),
  tonnage: integer("tonnage").notNull(),
  serialNumber: text("serial_number"),
  location: text("location"),

  // ─── Operational status ────────────────────────────────────────────────────
  status: text("status").notNull().default("idle"),
  // running / idle / stopped / maintenance
  machineStatus: text("machine_status"),
  // good / maintenance_needed / breakdown / new / retired
  conditionPercent: integer("condition_percent"),  // 0–100

  // ─── Purchase & depreciation ───────────────────────────────────────────────
  purchaseDate: timestamp("purchase_date", { withTimezone: true }),
  purchasePrice: numeric("purchase_price").notNull().default("0"),
  usefulLifeYears: integer("useful_life_years").notNull().default(10), // depreciationYears
  monthlyDepreciation: numeric("monthly_depreciation"),
  depreciationPerHour: numeric("depreciation_per_hour"),

  // ─── Loan / installment ────────────────────────────────────────────────────
  nextInstallmentDueDate: date("next_installment_due_date"),
  nextInstallmentAmount: numeric("next_installment_amount"),
  totalPaidAmount: numeric("total_paid_amount"),
  remainingDebt: numeric("remaining_debt"),

  // ─── Maintenance ───────────────────────────────────────────────────────────
  lastMaintenanceDate: date("last_maintenance_date"),
  nextMaintenanceDate: date("next_maintenance_date"),
  maintenanceCycleDays: integer("maintenance_cycle_days"),
  machineHistoryNote: text("machine_history_note"),

  // ─── QR / asset tag ────────────────────────────────────────────────────────
  qrCode: text("qr_code"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Machine = typeof machinesTable.$inferSelect;
