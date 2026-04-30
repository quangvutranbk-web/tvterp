import { pgTable, serial, integer, text, numeric, timestamp, date } from "drizzle-orm/pg-core";

export const ngRecordsTable = pgTable("ng_records", {
  id: serial("id").primaryKey(),
  productionOrderNo: text("production_order_no"),
  productId: integer("product_id"),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  workerId: integer("worker_id"),
  materialLot: text("material_lot"),
  shift: text("shift"),
  recordDate: date("record_date"),
  ngQty: integer("ng_qty").notNull().default(0),
  ngPercent: numeric("ng_percent"),
  ngType: text("ng_type").notNull(), // thiếu liệu / bavia / cháy liệu / sọc bạc / cong vênh / sai màu / xước / lõm / gãy chốt / dính khuôn / lỗi insert / lỗi kích thước
  rootCause: text("root_cause"),
  correctiveAction: text("corrective_action"),
  preventiveAction: text("preventive_action"),
  responsiblePerson: text("responsible_person"),
  dueDate: date("due_date"),
  status: text("status").notNull().default("open"), // open / in_progress / closed
  countermeasureId: integer("countermeasure_id"),
  costEstimate: numeric("cost_estimate"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NgRecord = typeof ngRecordsTable.$inferSelect;
