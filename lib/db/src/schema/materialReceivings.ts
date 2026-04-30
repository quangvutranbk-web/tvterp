import { pgTable, serial, text, numeric, timestamp, integer } from "drizzle-orm/pg-core";

export const materialReceivingsTable = pgTable("material_receivings", {
  id: serial("id").primaryKey(),
  materialId: integer("material_id").notNull(),
  materialCode: text("material_code").notNull(),
  qtyReceived: numeric("qty_received").notNull(),
  source: text("source").notNull().default("purchase"),
  lot: text("lot"),
  receivedDate: timestamp("received_date", { withTimezone: true }).notNull().defaultNow(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MaterialReceiving = typeof materialReceivingsTable.$inferSelect;
