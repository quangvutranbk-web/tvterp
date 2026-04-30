import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const productivityRecordsTable = pgTable("productivity_records", {
  id: serial("id").primaryKey(),
  productionOrderNo: text("production_order_no"),
  machineId: integer("machine_id"),
  productId: integer("product_id"),
  workerId: integer("worker_id"),
  shift: text("shift"),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  endTime: timestamp("end_time", { withTimezone: true }).notNull(),
  plannedQty: integer("planned_qty").notNull().default(0),
  actualOkQty: integer("actual_ok_qty").notNull().default(0),
  actualNgQty: integer("actual_ng_qty").notNull().default(0),
  standardCycleTime: numeric("standard_cycle_time"),
  cavity: integer("cavity").notNull().default(1),
  // Time breakdown (minutes)
  runningTimeMins: numeric("running_time_mins"),
  downtimeMins: numeric("downtime_mins"),
  setupTimeMins: numeric("setup_time_mins"),
  moldChangeTimeMins: numeric("mold_change_time_mins"),
  actualCycleTime: numeric("actual_cycle_time"),
  // OEE components (0-100%)
  oeeScore: numeric("oee_score"),
  availability: numeric("availability"),
  performance: numeric("performance"),
  qualityRate: numeric("quality_rate"),
  // Calculated fields stored for reporting
  productivityPerHour: numeric("productivity_per_hour"),
  productivityPerShift12h: numeric("productivity_per_shift_12h"),
  productivityPerDay24h: numeric("productivity_per_day_24h"),
  efficiencyPercent: numeric("efficiency_percent"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductivityRecord = typeof productivityRecordsTable.$inferSelect;
