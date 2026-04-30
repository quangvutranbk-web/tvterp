import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const mixingInstructionsTable = pgTable("mixing_instructions", {
  id: serial("id").primaryKey(),
  mixingInstructionNo: text("mixing_instruction_no").notNull().unique(),
  productionOrderId: integer("production_order_id"),
  productionOrderNo: text("production_order_no"),
  productionInstructionNo: text("production_instruction_no").notNull().default(""),
  productionInstructionId: integer("production_instruction_id"),
  productId: integer("product_id"),
  bomVersion: text("bom_version"),
  plannedQty: integer("planned_qty").notNull().default(0),
  virginMaterialCode: text("virgin_material_code"),
  recycledMaterialCode: text("recycled_material_code"),
  colorMasterbatchCode: text("color_masterbatch_code"),
  additiveCode: text("additive_code"),
  requiredTotalMaterialKg: numeric("required_total_material_kg").notNull().default("0"),
  virginMaterialKg: numeric("virgin_material_kg").notNull().default("0"),
  recycledMaterialKg: numeric("recycled_material_kg").notNull().default("0"),
  colorMasterbatchKg: numeric("color_masterbatch_kg").notNull().default("0"),
  additiveKg: numeric("additive_kg").notNull().default("0"),
  allowedRecyclePercent: numeric("allowed_recycle_percent").notNull().default("0"),
  actualRecyclePercent: numeric("actual_recycle_percent").notNull().default("0"),
  recycledLotNo: text("recycled_lot_no"),
  mixedBy: text("mixed_by"),
  mixedAt: timestamp("mixed_at", { withTimezone: true }),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  status: text("status").notNull().default("draft"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MixingInstruction = typeof mixingInstructionsTable.$inferSelect;
