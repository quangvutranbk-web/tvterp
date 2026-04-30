import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const receivablesTable = pgTable("receivables", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  customerOrderId: integer("customer_order_id"),
  customerId: integer("customer_id").notNull(),
  amount: numeric("amount").notNull().default("0"),
  paidAmount: numeric("paid_amount").notNull().default("0"),
  issueDate: timestamp("issue_date", { withTimezone: true }).notNull().defaultNow(),
  dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("unpaid"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Receivable = typeof receivablesTable.$inferSelect;
