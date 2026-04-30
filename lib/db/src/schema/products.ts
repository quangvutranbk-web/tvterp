import { pgTable, serial, text, integer, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";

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
});

export type Product = typeof productsTable.$inferSelect;
