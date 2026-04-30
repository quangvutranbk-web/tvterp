import { pgTable, serial, integer, text, timestamp, date } from "drizzle-orm/pg-core";

export const customerComplaintsTable = pgTable("customer_complaints", {
  id: serial("id").primaryKey(),
  complaintNo: text("complaint_no").notNull(),
  customerId: integer("customer_id"),
  customerName: text("customer_name"),
  customerPO: text("customer_po"),
  productId: integer("product_id"),
  internalProductCode: text("internal_product_code"),
  customerProductCode: text("customer_product_code"),
  productName: text("product_name"),
  deliveryNo: text("delivery_no"),
  lotNo: text("lot_no"),
  complaintDate: date("complaint_date"),
  complaintType: text("complaint_type"), // dimension / appearance / function / quantity / packaging / other
  complaintDescription: text("complaint_description"),
  complaintQty: integer("complaint_qty"),
  evidencePlaceholder: text("evidence_placeholder"),
  severity: text("severity").notNull().default("medium"), // low / medium / high / critical
  status: text("status").notNull().default("new"), // new / investigating / root_cause_found / corrective_action / closed
  responsibleDepartment: text("responsible_department"),
  owner: text("owner"),
  dueDate: date("due_date"),
  // 8D fields
  d1Team: text("d1_team"),
  d2Problem: text("d2_problem"),
  d3Containment: text("d3_containment"),
  d4RootCause: text("d4_root_cause"),
  d5CorrectiveAction: text("d5_corrective_action"),
  d6Implement: text("d6_implement"),
  d7Prevent: text("d7_prevent"),
  d8Closure: text("d8_closure"),
  customerResponse: text("customer_response"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CustomerComplaint = typeof customerComplaintsTable.$inferSelect;
