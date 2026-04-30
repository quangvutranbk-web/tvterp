import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const warehouseLocationsTable = pgTable("warehouse_locations", {
  id: serial("id").primaryKey(),
  locationCode: text("location_code").notNull().unique(),
  warehouse: text("warehouse").notNull().default("KHO1"),
  zone: text("zone"),
  rack: text("rack"),
  shelf: text("shelf"),
  bin: text("bin"),
  description: text("description"),
  capacity: integer("capacity"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type WarehouseLocation = typeof warehouseLocationsTable.$inferSelect;
