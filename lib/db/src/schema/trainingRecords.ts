import { pgTable, serial, integer, text, timestamp, date } from "drizzle-orm/pg-core";

export const trainingRecordsTable = pgTable("training_records", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").notNull(),
  productId: integer("product_id"),
  moldId: integer("mold_id"),
  machineId: integer("machine_id"),
  trainer: text("trainer"),
  qcInspector: text("qc_inspector"),
  trainingDate: date("training_date"),
  workerSignature: text("worker_signature"),
  qcResult: text("qc_result").default("pending"), // ok / ng / pending
  status: text("status").notNull().default("pending"), // pending / approved / rejected
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TrainingRecord = typeof trainingRecordsTable.$inferSelect;
