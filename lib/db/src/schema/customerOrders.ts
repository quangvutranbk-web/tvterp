import { pgTable, serial, text, integer, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";

export type CustomerOrderItemRow = {
  productId: number;
  quantity: number;
  unitPrice: number;
};

export const customerOrdersTable = pgTable("customer_orders", {
  id: serial("id").primaryKey(),
  poNumber: text("po_number").notNull().unique(),
  customerId: integer("customer_id").notNull(),
  orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
  dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("new"),
  totalAmount: numeric("total_amount").notNull().default("0"),
  notes: text("notes"),
  items: jsonb("items").$type<CustomerOrderItemRow[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerOrder = typeof customerOrdersTable.$inferSelect;
