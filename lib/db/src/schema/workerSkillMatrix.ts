import { pgTable, serial, integer, text, boolean, timestamp, date } from "drizzle-orm/pg-core";

export const workerSkillMatrixTable = pgTable("worker_skill_matrix", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  productId: integer("product_id"),
  moldId: integer("mold_id"),
  machineId: integer("machine_id"),
  experienceLevel: text("experience_level").notNull().default("new"), // new / trained / independent / expert
  totalRuns: integer("total_runs").notNull().default(0),
  lastRunDate: date("last_run_date"),
  qcApproved: boolean("qc_approved").notNull().default(false),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WorkerSkillMatrix = typeof workerSkillMatrixTable.$inferSelect;
