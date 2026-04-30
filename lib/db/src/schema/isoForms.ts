import { pgTable, serial, text, timestamp, integer } from "drizzle-orm/pg-core";

export const isoFormsTable = pgTable("iso_forms", {
  id: serial("id").primaryKey(),
  formCode: text("form_code").notNull().unique(),
  formName: text("form_name").notNull(),
  department: text("department").notNull(),
  isoStandard: text("iso_standard").notNull().default("ISO 9001:2015"),
  version: text("version").notNull().default("1.0"),
  effectiveDate: timestamp("effective_date", { withTimezone: true }),
  reviewDate: timestamp("review_date", { withTimezone: true }),
  status: text("status").notNull().default("draft"),
  approver: text("approver"),
  fileUrl: text("file_url"),
  qrCode: text("qr_code"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const isoFormRevisionsTable = pgTable("iso_form_revisions", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").notNull(),
  version: text("version").notNull(),
  changeDescription: text("change_description").notNull(),
  changedBy: text("changed_by").notNull(),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const isoFormUsageLogsTable = pgTable("iso_form_usage_logs", {
  id: serial("id").primaryKey(),
  formId: integer("form_id").notNull(),
  scannedBy: text("scanned_by"),
  scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
  result: text("result").notNull().default("Valid"),
  note: text("note"),
  userAgent: text("user_agent"),
});

export type ISOForm = typeof isoFormsTable.$inferSelect;
export type ISOFormRevision = typeof isoFormRevisionsTable.$inferSelect;
export type ISOFormUsageLog = typeof isoFormUsageLogsTable.$inferSelect;
