import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const workersTable = pgTable("workers", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  fullName: text("full_name").notNull(),
  shift: text("shift").notNull().default("A"),
  role: text("role").notNull().default("operator"),
  phone: text("phone"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Worker = typeof workersTable.$inferSelect;
