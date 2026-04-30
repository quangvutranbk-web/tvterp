import { pgTable, serial, text, integer, numeric, timestamp, jsonb } from "drizzle-orm/pg-core";

export type DeliveryScheduleItem = {
  deliveryDate: string;
  quantity: number;
  deliveryStatus: string; // pending | delivered | partial | late
};

export type CustomerOrderItemRow = {
  lineNo?: number;
  productId?: number;
  internalProductCode?: string | null;
  customerProductCode?: string | null;
  productName?: string | null;
  specification?: string | null;
  unit?: string | null;
  quantity: number;
  expectedDeliveryDate?: string | null;
  unitPrice: number;
  amount?: number | null;
  note?: string | null;
  // production planning
  productionOrderNo?: string | null;
  machineId?: number | null;
  moldId?: number | null;
  standardCycleTime?: number | null;
  materialType?: string | null;
  bomId?: number | null;
  scrapRate?: number | null;
  qcStandard?: string | null;
  lotNo?: string | null;
  qrTrackingCode?: string | null;
  // delivery schedule per item
  deliverySchedule?: DeliveryScheduleItem[];
};

export const customerOrdersTable = pgTable("customer_orders", {
  id: serial("id").primaryKey(),
  poNumber: text("po_number").notNull().unique(),
  customerId: integer("customer_id").notNull(),
  // extended header fields
  customerOrderNo: text("customer_order_no"),
  customerCode: text("customer_code"),
  supplierCode: text("supplier_code"),
  model: text("model"),
  customerAddress: text("customer_address"),
  supplierAddress: text("supplier_address"),
  customerPhone: text("customer_phone"),
  supplierPhone: text("supplier_phone"),
  customerContact: text("customer_contact"),
  supplierContact: text("supplier_contact"),
  customerPO: text("customer_po"),
  deliveryPlace: text("delivery_place"),
  paymentTerm: text("payment_term"),
  currency: text("currency").default("VND"),
  taxRate: numeric("tax_rate").default("0"),
  // existing fields
  orderDate: timestamp("order_date", { withTimezone: true }).notNull().defaultNow(),
  dueDate: timestamp("due_date", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("draft"),
  orderType: text("order_type").notNull().default("confirmed"),
  forecastMonth: text("forecast_month"),
  priority: text("priority").notNull().default("normal"),
  totalAmount: numeric("total_amount").notNull().default("0"),
  notes: text("notes"),
  items: jsonb("items").$type<CustomerOrderItemRow[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerOrder = typeof customerOrdersTable.$inferSelect;
