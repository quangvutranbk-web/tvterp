import { pgTable, serial, integer, text, timestamp, date, boolean } from "drizzle-orm/pg-core";

export const returnExchangesTable = pgTable("return_exchanges", {
  id: serial("id").primaryKey(),
  returnNo: text("return_no").notNull().unique(),
  customerId: integer("customer_id"),
  customerName: text("customer_name"),
  customerPO: text("customer_po"),
  originalDeliveryNo: text("original_delivery_no"),
  originalSalesOrderNo: text("original_sales_order_no"),
  productId: integer("product_id"),
  internalProductCode: text("internal_product_code"),
  customerProductCode: text("customer_product_code"),
  productName: text("product_name"),
  returnQty: integer("return_qty").notNull().default(0),
  replacementQty: integer("replacement_qty").notNull().default(0),
  reasonType: text("reason_type").notNull().default("NG"),
  // NG / Giao thiếu / Giao sai hàng / Đổi hàng / Khác
  reasonDescription: text("reason_description"),
  returnDate: date("return_date"),
  status: text("status").notNull().default("draft"),
  // draft / waiting_qc / approved / scrap_received / replacement_planned / replacement_delivered / closed / cancelled
  responsiblePerson: text("responsible_person"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  note: text("note"),

  // Replacement delivery tracking
  replacementDeliveryNo: text("replacement_delivery_no"),
  replacementDeliveryDate: date("replacement_delivery_date"),
  replacementDeliveryStatus: text("replacement_delivery_status"),
  // pending / in_transit / delivered

  // Scrap/recycling link (auto-created when status → scrap_received + reasonType = NG)
  linkedScrapLotNo: text("linked_scrap_lot_no"),

  // Customer system fields
  hasCustomerSystem: boolean("has_customer_system").notNull().default(false),
  customerSystemDocNo: text("customer_system_doc_no"),
  deliveryNoteTemplateType: text("delivery_note_template_type").notNull().default("tvt"),
  // tvt = Thiên Việt Thanh form / customer_system

  deliveryAddress: text("delivery_address"),
  preparedBy: text("prepared_by"),
  deliveredBy: text("delivered_by"),

  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ReturnExchange = typeof returnExchangesTable.$inferSelect;
