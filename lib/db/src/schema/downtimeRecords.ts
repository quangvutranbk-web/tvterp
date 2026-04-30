import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const downtimeRecordsTable = pgTable("downtime_records", {
  id: serial("id").primaryKey(),
  machineId: integer("machine_id"),
  productionOrderNo: text("production_order_no"),
  downtimeType: text("downtime_type").notNull().default("other"),
  startTime: timestamp("start_time", { withTimezone: true }).notNull(),
  endTime: timestamp("end_time", { withTimezone: true }),
  durationMinutes: numeric("duration_minutes"),
  reason: text("reason"),
  responsibleDepartment: text("responsible_department"),
  actionTaken: text("action_taken"),
  status: text("status").notNull().default("open"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type DowntimeRecord = typeof downtimeRecordsTable.$inferSelect;
