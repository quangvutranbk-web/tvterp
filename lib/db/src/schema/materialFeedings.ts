import { pgTable, serial, text, integer, numeric, timestamp } from "drizzle-orm/pg-core";

export const materialFeedingsTable = pgTable("material_feedings", {
  id: serial("id").primaryKey(),
  feedingNo: text("feeding_no").notNull().unique(),
  productionOrderId: integer("production_order_id"),
  productionOrderNo: text("production_order_no"),
  materialLotNo: text("material_lot_no"),
  materialCode: text("material_code").notNull(),
  quantityIssued: numeric("quantity_issued").notNull().default("0"),
  issuedBy: text("issued_by"),
  issuedAt: timestamp("issued_at", { withTimezone: true }),
  receivedBy: text("received_by"),
  status: text("status").notNull().default("planned"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MaterialFeeding = typeof materialFeedingsTable.$inferSelect;
