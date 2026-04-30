import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const machinesTable = pgTable("machines", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  tonnage: integer("tonnage").notNull(),
  status: text("status").notNull().default("idle"),
  location: text("location"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Machine = typeof machinesTable.$inferSelect;
