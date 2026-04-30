import { pgTable, serial, text, integer, numeric, timestamp, date } from "drizzle-orm/pg-core";

export const machinesTable = pgTable("machines", {
  // ─── Core (existing, unchanged) ────────────────────────────────────────────
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  tonnage: integer("tonnage").notNull(),
  status: text("status").notNull().default("idle"),
  // Production status: running / idle / stopped / maintenance
  location: text("location"),
  purchasePrice: numeric("purchase_price").notNull().default("0"),
  purchaseDate: timestamp("purchase_date", { withTimezone: true }),
  usefulLifeYears: integer("useful_life_years").notNull().default(10),
  depreciationMethod: text("depreciation_method").notNull().default("straight_line"),
  costPerHour: numeric("cost_per_hour").notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),

  // ─── Machine physical condition (new) ──────────────────────────────────────
  machineStatus: text("machine_status"),
  // good / maintenance_needed / breakdown / new / retired
  qrCode: text("qr_code"),

  // ─── Cycle time & mold (new) ───────────────────────────────────────────────
  cycleTimeStandard: integer("cycle_time_standard"),
  cycleTimeActual: integer("cycle_time_actual"),
  cavity: integer("cavity"),

  // ─── Maintenance tracking (new) ────────────────────────────────────────────
  lastMaintenanceDate: date("last_maintenance_date"),
  nextMaintenanceDate: date("next_maintenance_date"),
  maintenanceCycleDays: integer("maintenance_cycle_days"),
  downtimeHours: numeric("downtime_hours").default("0"),
  breakdownCount: integer("breakdown_count").default(0),

  // ─── Finance extensions (new) ──────────────────────────────────────────────
  depreciationPerHour: numeric("depreciation_per_hour"),
  monthlyDepreciation: numeric("monthly_depreciation"),
  loanAmount: numeric("loan_amount"),
  monthlyPayment: numeric("monthly_payment"),
  remainingLoan: numeric("remaining_loan"),

  // ─── Stored OEE aggregates (new) ───────────────────────────────────────────
  oee: numeric("oee"),
  availability: numeric("availability"),
  performance: numeric("performance"),
  qualityRate: numeric("quality_rate"),
});

export type Machine = typeof machinesTable.$inferSelect;
