import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const maintenancePlansTable = pgTable("maintenance_plans", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  targetType: text("target_type").notNull().default("machine"),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  type: text("type").notNull().default("preventive"),
  title: text("title").notNull(),
  description: text("description"),
  frequencyDays: integer("frequency_days").notNull().default(30),
  nextDueDate: timestamp("next_due_date", { withTimezone: true }),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const maintenanceLogsTable = pgTable("maintenance_logs", {
  id: serial("id").primaryKey(),
  planId: integer("plan_id"),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  type: text("type").notNull().default("preventive"),
  title: text("title").notNull(),
  description: text("description"),
  performedBy: text("performed_by"),
  downtimeHours: integer("downtime_hours").notNull().default(0),
  status: text("status").notNull().default("open"),
  scheduledDate: timestamp("scheduled_date", { withTimezone: true }),
  completedDate: timestamp("completed_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MaintenancePlan = typeof maintenancePlansTable.$inferSelect;
export type MaintenanceLog = typeof maintenanceLogsTable.$inferSelect;
