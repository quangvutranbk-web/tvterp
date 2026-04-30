import { pgTable, serial, text, numeric, timestamp, integer } from "drizzle-orm/pg-core";

export const materialLotsTable = pgTable("material_lots", {
  id: serial("id").primaryKey(),
  lotNo: text("lot_no").notNull().unique(),
  materialCode: text("material_code").notNull(),
  materialName: text("material_name").notNull(),
  supplier: text("supplier"),
  source: text("source").notNull().default("self_purchased"),
  receivedDate: timestamp("received_date", { withTimezone: true }).notNull().defaultNow(),
  quantity: numeric("quantity").notNull().default("0"),
  unit: text("unit").notNull().default("kg"),
  remainingQty: numeric("remaining_qty").notNull().default("0"),
  locationId: integer("location_id"),
  locationCode: text("location_code"),
  expiryDate: timestamp("expiry_date", { withTimezone: true }),
  status: text("status").notNull().default("available"),
  qrCode: text("qr_code"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MaterialLot = typeof materialLotsTable.$inferSelect;
