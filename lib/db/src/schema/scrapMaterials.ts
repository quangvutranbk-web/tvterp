import { pgTable, serial, text, numeric, timestamp, boolean, integer } from "drizzle-orm/pg-core";

export const scrapMaterialsTable = pgTable("scrap_materials", {
  id: serial("id").primaryKey(),
  lotNo: text("lot_no").notNull().unique(),
  sourceType: text("source_type").notNull().default("runner"),
  productId: integer("product_id"),
  materialCode: text("material_code"),
  color: text("color"),
  weightKg: numeric("weight_kg").notNull().default("0"),
  productionOrderNo: text("production_order_no"),
  machineId: integer("machine_id"),
  reusable: boolean("reusable").notNull().default(true),
  recycleStatus: text("recycle_status").notNull().default("waiting"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ScrapMaterial = typeof scrapMaterialsTable.$inferSelect;
