import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const labelRecordsTable = pgTable("label_records", {
  id: serial("id").primaryKey(),
  productCode: text("product_code").notNull(),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  boxNumber: integer("box_number").notNull(),
  totalBoxes: integer("total_boxes").notNull(),
  productionOrder: text("production_order"),
  lotNumber: text("lot_number"),
  customerName: text("customer_name"),
  qrCode: text("qr_code").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LabelRecord = typeof labelRecordsTable.$inferSelect;
