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
  // Calculated fields stored for reporting
  productivityPerHour: numeric("productivity_per_hour"),
  productivityPerShift12h: numeric("productivity_per_shift_12h"),
  productivityPerDay24h: numeric("productivity_per_day_24h"),
  efficiencyPercent: numeric("efficiency_percent"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductivityRecord = typeof productivityRecordsTable.$inferSelect;
