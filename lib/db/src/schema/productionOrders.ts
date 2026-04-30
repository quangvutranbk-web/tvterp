import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const productionOrdersTable = pgTable("production_orders", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  customerOrderId: integer("customer_order_id"),
  productId: integer("product_id").notNull(),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  workerId: integer("worker_id"),
  targetQty: integer("target_qty").notNull().default(0),
  okQty: integer("ok_qty").notNull().default(0),
  ngQty: integer("ng_qty").notNull().default(0),
  status: text("status").notNull().default("pending"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  endDate: timestamp("end_date", { withTimezone: true }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductionOrder = typeof productionOrdersTable.$inferSelect;
