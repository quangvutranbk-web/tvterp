import { pgTable, serial, text, numeric, timestamp, boolean, integer } from "drizzle-orm/pg-core";

export const recyclingRecordsTable = pgTable("recycling_records", {
  id: serial("id").primaryKey(),
  source: text("source").notNull().default("runner"),
  materialCode: text("material_code").notNull(),
  materialName: text("material_name").notNull(),
  quantity: numeric("quantity").notNull(),
  reusable: boolean("reusable").notNull().default(true),
  recycledQty: numeric("recycled_qty").notNull().default("0"),
  reuseRatio: numeric("reuse_ratio").notNull().default("0"),
  productionOrderId: integer("production_order_id"),
  recordDate: timestamp("record_date", { withTimezone: true }).notNull().defaultNow(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type RecyclingRecord = typeof recyclingRecordsTable.$inferSelect;
