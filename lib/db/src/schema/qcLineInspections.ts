import { pgTable, serial, integer, text, numeric, timestamp } from "drizzle-orm/pg-core";

export const qcLineInspectionsTable = pgTable("qc_line_inspections", {
  id: serial("id").primaryKey(),
  productionOrderNo: text("production_order_no"),
  productId: integer("product_id"),
  machineId: integer("machine_id"),
  workerId: integer("worker_id"),
  scheduledTime: timestamp("scheduled_time", { withTimezone: true }),
  inspectionTime: timestamp("inspection_time", { withTimezone: true }),
  inspector: text("inspector"),
  productWeightG: numeric("product_weight_g"),
  visualResult: text("visual_result").default("pending"), // ok / ng / pending
  dimensionResult: text("dimension_result").default("pending"),
  colorResult: text("color_result").default("pending"),
  sampleQty: integer("sample_qty").notNull().default(5),
  okQty: integer("ok_qty").notNull().default(0),
  ngQty: integer("ng_qty").notNull().default(0),
  weightStatus: text("weight_status"), // ok / overweight / underweight
  status: text("status").notNull().default("pending"), // ok / ng / pending / overdue
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type QcLineInspection = typeof qcLineInspectionsTable.$inferSelect;
