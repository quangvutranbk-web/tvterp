import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const machinesTable = pgTable("machines", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  tonnage: integer("tonnage").notNull(),
  status: text("status").notNull().default("idle"),
  location: text("location"),
  purchasePrice: numeric("purchase_price").notNull().default("0"),
  purchaseDate: timestamp("purchase_date", { withTimezone: true }),
  usefulLifeYears: integer("useful_life_years").notNull().default(10),
  depreciationMethod: text("depreciation_method").notNull().default("straight_line"),
  costPerHour: numeric("cost_per_hour").notNull().default("0"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Machine = typeof machinesTable.$inferSelect;
