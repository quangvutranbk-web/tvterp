import { pgTable, serial, text, integer, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";
import type { BomSnapshot } from "./productionInstructions";

export const productionOrdersTable = pgTable("production_orders", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  customerOrderId: integer("customer_order_id"),
  customerOrderNo: text("customer_order_no"),
  customerPo: text("customer_po"),
  productId: integer("product_id").notNull(),
  internalProductCode: text("internal_product_code"),
  customerProductCode: text("customer_product_code"),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  workerId: integer("worker_id"),
  plannedQty: integer("planned_qty").notNull().default(0),
  okQty: integer("ok_qty").notNull().default(0),
  ngQty: integer("ng_qty").notNull().default(0),
  shift: text("shift"),
  status: text("status").notNull().default("draft"),
  plannedStart: timestamp("planned_start", { withTimezone: true }).notNull().defaultNow(),
  plannedEnd: timestamp("planned_end", { withTimezone: true }).notNull(),
  bomSnapshot: jsonb("bom_snapshot").$type<BomSnapshot[]>().notNull().default([]),
  cycleTimeSnapshot: numeric("cycle_time_snapshot"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductionOrder = typeof productionOrdersTable.$inferSelect;
