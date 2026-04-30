import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const cycleTimeMastersTable = pgTable("cycle_time_masters", {
  id: serial("id").primaryKey(),
  productId: integer("product_id"),
  internalProductCode: text("internal_product_code"),
  customerProductCode: text("customer_product_code"),
  productName: text("product_name").notNull(),
  moldId: integer("mold_id"),
  machineTon: integer("machine_ton").notNull(),
  cavity: integer("cavity").notNull().default(1),
  cycleTimeSeconds: numeric("cycle_time_seconds").notNull(),
  effectiveDate: timestamp("effective_date", { withTimezone: true }).notNull().defaultNow(),
  version: integer("version").notNull().default(1),
  status: text("status").notNull().default("draft"), // draft | effective | obsolete
  reasonForChange: text("reason_for_change"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CycleTimeMaster = typeof cycleTimeMastersTable.$inferSelect;
