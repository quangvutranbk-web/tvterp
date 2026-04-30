import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const moldsTable = pgTable("molds", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  cavities: integer("cavities").notNull().default(1),
  status: text("status").notNull().default("available"),
  shotsCount: integer("shots_count").notNull().default(0),
  maxShots: integer("max_shots").notNull().default(100000),
  location: text("location"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Mold = typeof moldsTable.$inferSelect;
