import { pgTable, serial, text, integer, numeric, boolean, date, timestamp } from "drizzle-orm/pg-core";

// ─── Company Info ─────────────────────────────────────────────────────────────
export const companyInfoTable = pgTable("company_info", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().default("Thiên Việt Thanh"),
  taxCode: text("tax_code"),
  address: text("address"),
  phone: text("phone"),
  email: text("email"),
  website: text("website"),
  representative: text("representative"),
  bankAccount: text("bank_account"),
  bankName: text("bank_name"),
  notes: text("notes"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow(),
});
export type CompanyInfo = typeof companyInfoTable.$inferSelect;

// ─── Units of Measurement ─────────────────────────────────────────────────────
export const unitsTable = pgTable("units", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type Unit = typeof unitsTable.$inferSelect;

// ─── NG Defect Types ──────────────────────────────────────────────────────────
export const ngDefectTypesTable = pgTable("ng_defect_types", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category"),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type NgDefectType = typeof ngDefectTypesTable.$inferSelect;

// ─── Material Types ───────────────────────────────────────────────────────────
export const materialTypesTable = pgTable("material_types", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type MaterialType = typeof materialTypesTable.$inferSelect;

// ─── Product Groups ───────────────────────────────────────────────────────────
export const productGroupsTable = pgTable("product_groups", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type ProductGroup = typeof productGroupsTable.$inferSelect;

// ─── Warehouses ───────────────────────────────────────────────────────────────
export const warehousesTable = pgTable("warehouses", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  location: text("location"),
  type: text("type").notNull().default("material"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type Warehouse = typeof warehousesTable.$inferSelect;

// ─── Product Versions ─────────────────────────────────────────────────────────
export const productVersionsTable = pgTable("product_versions", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull(),
  version: integer("version").notNull().default(1),
  productName: text("product_name").notNull(),
  customerProductCode: text("customer_product_code"),
  specification: text("specification"),
  unitPrice: numeric("unit_price").notNull().default("0"),
  packingStandard: text("packing_standard"),
  effectiveFrom: date("effective_from").notNull(),
  effectiveTo: date("effective_to"),
  changeReason: text("change_reason"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type ProductVersion = typeof productVersionsTable.$inferSelect;

// ─── Customer Price History ───────────────────────────────────────────────────
export const customerPriceHistoryTable = pgTable("customer_price_history", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  productId: integer("product_id").notNull(),
  oldPrice: numeric("old_price"),
  newPrice: numeric("new_price").notNull(),
  effectiveFrom: date("effective_from").notNull(),
  applyScope: text("apply_scope").notNull().default("from_effective"),
  approvedBy: text("approved_by"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export type CustomerPriceHistory = typeof customerPriceHistoryTable.$inferSelect;
