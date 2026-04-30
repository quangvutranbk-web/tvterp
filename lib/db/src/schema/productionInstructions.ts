import { pgTable, serial, text, integer, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";

export type BomSnapshot = {
  materialId: number;
  materialCode: string;
  materialName: string;
  quantity: number;
  scrapRate: number;
};

export const productionInstructionsTable = pgTable("production_instructions", {
  id: serial("id").primaryKey(),
  instructionNo: text("instruction_no").notNull().unique(),
  productionOrderNo: text("production_order_no"),
  customerOrderNo: text("customer_order_no"),
  productId: integer("product_id"),
  internalProductCode: text("internal_product_code"),
  customerProductCode: text("customer_product_code"),
  productName: text("product_name").notNull(),
  machineId: integer("machine_id"),
  moldId: integer("mold_id"),
  bomSnapshot: jsonb("bom_snapshot").$type<BomSnapshot[]>().notNull().default([]),
  bomVersion: text("bom_version"),
  standardCycleTime: numeric("standard_cycle_time"),
  plannedQty: integer("planned_qty").notNull().default(0),
  plannedStartDate: timestamp("planned_start_date", { withTimezone: true }),
  plannedEndDate: timestamp("planned_end_date", { withTimezone: true }),
  shift: text("shift"),
  operator: text("operator"),
  materialType: text("material_type").notNull().default("self_material"),
  status: text("status").notNull().default("draft"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ProductionInstruction = typeof productionInstructionsTable.$inferSelect;
