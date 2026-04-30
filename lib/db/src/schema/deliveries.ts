import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const deliveriesTable = pgTable("deliveries", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  customerOrderId: integer("customer_order_id"),
  customerId: integer("customer_id").notNull(),
  productId: integer("product_id").notNull(),
  quantity: integer("quantity").notNull(),
  deliveryDate: timestamp("delivery_date", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("scheduled"),
  carrier: text("carrier"),
  trackingCode: text("tracking_code"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Delivery = typeof deliveriesTable.$inferSelect;
