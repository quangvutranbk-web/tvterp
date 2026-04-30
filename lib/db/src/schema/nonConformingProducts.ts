import { pgTable, serial, integer, text, timestamp, boolean } from "drizzle-orm/pg-core";

export const nonConformingProductsTable = pgTable("non_conforming_products", {
  id: serial("id").primaryKey(),
  ncpNo: text("ncp_no").notNull(),
  source: text("source").notNull().default("in_process_qc"), // in_process_qc / final_qc / customer_complaint / warehouse / delivery
  productId: integer("product_id"),
  productName: text("product_name"),
  lotNo: text("lot_no"),
  quantity: integer("quantity").notNull().default(0),
  defectType: text("defect_type"),
  description: text("description"),
  detectedBy: text("detected_by"),
  detectedAt: timestamp("detected_at", { withTimezone: true }),
  location: text("location"),
  status: text("status").notNull().default("waiting_review"), // waiting_review / hold / rework / scrap / use_as_is / return / closed
  dispositionDecision: text("disposition_decision"),
  dispositionNote: text("disposition_note"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  deliveryBlocked: boolean("delivery_blocked").notNull().default(true),
  relatedComplaintNo: text("related_complaint_no"),
  linkedCapa: text("linked_capa"),
  actionTaken: text("action_taken"),
  verifiedBy: text("verified_by"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NonConformingProduct = typeof nonConformingProductsTable.$inferSelect;
