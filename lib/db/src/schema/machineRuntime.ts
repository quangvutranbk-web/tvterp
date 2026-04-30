import { pgTable, integer, text, timestamp } from "drizzle-orm/pg-core";

export const machineRuntimeTable = pgTable("machine_runtime", {
  machineId: integer("machine_id").primaryKey(),
  currentProductionOrderId: integer("current_production_order_id"),
  okQty: integer("ok_qty").notNull().default(0),
  ngQty: integer("ng_qty").notNull().default(0),
  status: text("status").notNull().default("idle"),
  lastUpdate: timestamp("last_update", { withTimezone: true }).notNull().defaultNow(),
});

export type MachineRuntime = typeof machineRuntimeTable.$inferSelect;
