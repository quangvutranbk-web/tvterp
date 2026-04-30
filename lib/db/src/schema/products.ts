import { pgTable, serial, text, integer, numeric, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";

export type BomItem = {
  materialId: number;
  quantity: number;
  scrapRate?: number;
};

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default("cái"),
  cycleTimeSec: integer("cycle_time_sec").notNull().default(30),
  cavities: integer("cavities").notNull().default(1),
  unitPrice: numeric("unit_price").notNull().default("0"),
  moldId: integer("mold_id"),
  bom: jsonb("bom").$type<BomItem[]>().notNull().default([]),
  customerCode: text("customer_code"),
  stockQty: integer("stock_qty").notNull().default(0),
  materialType: text("material_type").default("self_material"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  // Mixing / BOM extension
  virginMaterialCode: text("virgin_material_code"),
  recycledMaterialAllowed: boolean("recycled_material_allowed").notNull().default(false),
  maxRecyclePercent: numeric("max_recycle_percent").notNull().default("0"),
  colorMasterbatchPercent: numeric("color_masterbatch_percent").notNull().default("0"),
  additivePercent: numeric("additive_percent").notNull().default("0"),
  scrapRate: numeric("scrap_rate").notNull().default("2"),
  // Weight control (grams)
  standardWeightG: numeric("standard_weight_g"),
  weightTolerancePlusG: numeric("weight_tolerance_plus_g"),
  weightToleranceMinusG: numeric("weight_tolerance_minus_g"),
  isActive: boolean("is_active").notNull().default(true),
});

export type Product = typeof productsTable.$inferSelect;
