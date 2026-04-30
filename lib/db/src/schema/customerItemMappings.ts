import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const customerItemMappingsTable = pgTable("customer_item_mappings", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  internalCode: text("internal_code").notNull(),
  customerCode: text("customer_code").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerItemMapping = typeof customerItemMappingsTable.$inferSelect;
