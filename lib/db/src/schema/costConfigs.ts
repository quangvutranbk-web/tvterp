import { pgTable, serial, numeric, integer, timestamp } from "drizzle-orm/pg-core";

export const costConfigsTable = pgTable("cost_configs", {
  id: serial("id").primaryKey(),
  laborCostPerHour: numeric("labor_cost_per_hour").notNull().default("50000"),
  overheadPercent: numeric("overhead_percent").notNull().default("10"),
  workingHoursPerMonth: integer("working_hours_per_month").notNull().default(200),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CostConfig = typeof costConfigsTable.$inferSelect;
