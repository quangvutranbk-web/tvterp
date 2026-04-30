import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const departmentsTable = pgTable("departments", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  managerId: integer("manager_id"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Department = typeof departmentsTable.$inferSelect;

export const positionsTable = pgTable("positions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  title: text("title").notNull(),
  departmentId: integer("department_id"),
  level: integer("level").notNull().default(1),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Position = typeof positionsTable.$inferSelect;

export const employeesTable = pgTable("employees", {
  id: serial("id").primaryKey(),
  employeeCode: text("employee_code").notNull().unique(),
  fullName: text("full_name").notNull(),
  departmentId: integer("department_id"),
  positionId: integer("position_id"),
  jobTitle: text("job_title"),
  taskDescription: text("task_description"),
  phone: text("phone"),
  email: text("email"),
  startDate: timestamp("start_date", { withTimezone: true }),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Employee = typeof employeesTable.$inferSelect;

export const taskAssignmentsTable = pgTable("task_assignments", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").notNull(),
  taskName: text("task_name").notNull(),
  moduleRelated: text("module_related"),
  responsibility: text("responsibility"),
  startDate: timestamp("start_date", { withTimezone: true }),
  dueDate: timestamp("due_date", { withTimezone: true }),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type TaskAssignment = typeof taskAssignmentsTable.$inferSelect;
