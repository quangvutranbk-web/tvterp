import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const qualityInspectionsTable = pgTable("quality_inspections", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  type: text("type").notNull().default("in_process"),
  productionOrderId: integer("production_order_id"),
  productId: integer("product_id"),
  inspectorId: integer("inspector_id"),
  inspectedQty: integer("inspected_qty").notNull().default(0),
  passedQty: integer("passed_qty").notNull().default(0),
  failedQty: integer("failed_qty").notNull().default(0),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  inspectedAt: timestamp("inspected_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const defectsTable = pgTable("defects", {
  id: serial("id").primaryKey(),
  inspectionId: integer("inspection_id").notNull(),
  defectType: text("defect_type").notNull(),
  quantity: integer("quantity").notNull().default(1),
  severity: text("severity").notNull().default("minor"),
  description: text("description"),
  actionTaken: text("action_taken"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type QualityInspection = typeof qualityInspectionsTable.$inferSelect;
export type Defect = typeof defectsTable.$inferSelect;
