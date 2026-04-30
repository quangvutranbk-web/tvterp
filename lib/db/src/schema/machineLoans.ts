import { pgTable, serial, integer, numeric, text, timestamp } from "drizzle-orm/pg-core";

export const machineLoansTable = pgTable("machine_loans", {
  id: serial("id").primaryKey(),
  machineId: integer("machine_id").notNull(),
  totalLoan: numeric("total_loan").notNull().default("0"),
  monthlyPayment: numeric("monthly_payment").notNull().default("0"),
  interestRate: numeric("interest_rate").notNull().default("0"),
  remainingBalance: numeric("remaining_balance").notNull().default("0"),
  startDate: timestamp("start_date", { withTimezone: true }).notNull().defaultNow(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type MachineLoan = typeof machineLoansTable.$inferSelect;
