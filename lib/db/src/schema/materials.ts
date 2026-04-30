import { pgTable, serial, text, boolean, timestamp, numeric } from "drizzle-orm/pg-core";

export const materialsTable = pgTable("materials", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  unit: text("unit").notNull(),
  stockQty: numeric("stock_qty").notNull().default("0"),
  unitPrice: numeric("unit_price").notNull().default("0"),
  customerCode: text("customer_code"),
  reorderLevel: numeric("reorder_level").notNull().default("0"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Material = typeof materialsTable.$inferSelect;
