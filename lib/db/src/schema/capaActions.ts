import { pgTable, serial, text, timestamp, date } from "drizzle-orm/pg-core";

export const capaActionsTable = pgTable("capa_actions", {
  id: serial("id").primaryKey(),
  capaNo: text("capa_no").notNull(),
  linkedComplaintNo: text("linked_complaint_no"),
  linkedNcpNo: text("linked_ncp_no"),
  problemDescription: text("problem_description").notNull(),
  rootCause: text("root_cause"),
  temporaryAction: text("temporary_action"),
  correctiveAction: text("corrective_action"),
  preventiveAction: text("preventive_action"),
  responsiblePerson: text("responsible_person"),
  dueDate: date("due_date"),
  effectivenessCheckDate: date("effectiveness_check_date"),
  effectivenessResult: text("effectiveness_result").notNull().default("pending"), // effective / not_effective / pending
  status: text("status").notNull().default("open"), // open / in_progress / waiting_verification / closed
  // 8D optional
  d1Team: text("d1_team"),
  d2Problem: text("d2_problem"),
  d3Containment: text("d3_containment"),
  d4RootCause: text("d4_root_cause"),
  d5CorrectiveAction: text("d5_corrective_action"),
  d6Implement: text("d6_implement"),
  d7Prevent: text("d7_prevent"),
  d8Closure: text("d8_closure"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export type CapaAction = typeof capaActionsTable.$inferSelect;
