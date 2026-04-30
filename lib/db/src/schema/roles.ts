import { pgTable, serial, text, boolean, integer, timestamp } from "drizzle-orm/pg-core";

export const rolesTable = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Role = typeof rolesTable.$inferSelect;

export const rolePermissionsTable = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").notNull(),
  moduleName: text("module_name").notNull(),
  canView: boolean("can_view").notNull().default(false),
  canCreate: boolean("can_create").notNull().default(false),
  canEdit: boolean("can_edit").notNull().default(false),
  canDelete: boolean("can_delete").notNull().default(false),
  canApprove: boolean("can_approve").notNull().default(false),
  canExport: boolean("can_export").notNull().default(false),
  canImport: boolean("can_import").notNull().default(false),
  canPrint: boolean("can_print").notNull().default(false),
  canScanQr: boolean("can_scan_qr").notNull().default(false),
});

export type RolePermission = typeof rolePermissionsTable.$inferSelect;
