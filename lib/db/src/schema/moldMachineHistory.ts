import { pgTable, serial, integer, numeric, text, timestamp, date } from "drizzle-orm/pg-core";

export const moldMachineHistoryTable = pgTable("mold_machine_history", {
  id: serial("id").primaryKey(),
  moldId: integer("mold_id").notNull(),
  machineId: integer("machine_id").notNull(),
  productId: integer("product_id"),
  lastRunDate: date("last_run_date"),
  totalRuns: integer("total_runs").notNull().default(0),
  successRate: numeric("success_rate"),
  averageCycleTime: numeric("average_cycle_time"),
  issueNote: text("issue_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MoldMachineHistory = typeof moldMachineHistoryTable.$inferSelect;
