import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const labelTemplatesTable = pgTable("label_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  fileData: text("file_data").notNull(),
  mappingJson: text("mapping_json").notNull().default("[]"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type LabelTemplate = typeof labelTemplatesTable.$inferSelect;
