import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";

export const countermeasuresTable = pgTable("countermeasures", {
  id: serial("id").primaryKey(),
  ngType: text("ng_type").notNull(),
  problem: text("problem").notNull(),
  rootCause: text("root_cause"),
  temporaryAction: text("temporary_action"),
  permanentAction: text("permanent_action"),
  recommendedMachineSetting: text("recommended_machine_setting"),
  relatedProductId: integer("related_product_id"),
  relatedMoldId: integer("related_mold_id"),
  relatedMaterial: text("related_material"),
  effectivenessResult: text("effectiveness_result"),
  usageCount: integer("usage_count").notNull().default(0),
  successCount: integer("success_count").notNull().default(0),
  status: text("status").notNull().default("active"), // active / archived
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Countermeasure = typeof countermeasuresTable.$inferSelect;
