import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import {
  db,
  customersTable,
  customerOrdersTable,
  productionOrdersTable,
  machinesTable,
  receivablesTable,
  deliveriesTable,
} from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetRecentActivityResponse,
  GetProductionByMachineResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [{ totalCustomers }] = await db
    .select({ totalCustomers: sql<number>`count(*)::int` })
    .from(customersTable);

  const [{ openCustomerOrders }] = await db
    .select({ openCustomerOrders: sql<number>`count(*)::int` })
    .from(customerOrdersTable)
    .where(sql`${customerOrdersTable.status} not in ('completed', 'cancelled')`);

  const [{ runningProductionOrders }] = await db
    .select({ runningProductionOrders: sql<number>`count(*)::int` })
    .from(productionOrdersTable)
    .where(eq(productionOrdersTable.status, "running"));

  const [{ finishedToday }] = await db
    .select({
      finishedToday: sql<number>`coalesce(sum(${productionOrdersTable.okQty}), 0)::int`,
    })
    .from(productionOrdersTable)
    .where(sql`date(${productionOrdersTable.plannedStart}) = current_date`);

  const [{ ngToday }] = await db
    .select({
      ngToday: sql<number>`coalesce(sum(${productionOrdersTable.ngQty}), 0)::int`,
    })
    .from(productionOrdersTable)
    .where(sql`date(${productionOrdersTable.plannedStart}) = current_date`);

  const [{ runningMachines }] = await db
    .select({ runningMachines: sql<number>`count(*)::int` })
    .from(machinesTable)
    .where(eq(machinesTable.status, "running"));

  const [{ stoppedMachines }] = await db
    .select({ stoppedMachines: sql<number>`count(*)::int` })
    .from(machinesTable)
    .where(sql`${machinesTable.status} != 'running'`);

  const [{ pendingDeliveries }] = await db
    .select({ pendingDeliveries: sql<number>`count(*)::int` })
    .from(deliveriesTable)
    .where(sql`${deliveriesTable.status} != 'delivered'`);

  const [{ outstandingReceivables }] = await db
    .select({
      outstandingReceivables: sql<string>`coalesce(sum(${receivablesTable.amount} - ${receivablesTable.paidAmount}), 0)`,
    })
    .from(receivablesTable)
    .where(sql`${receivablesTable.status} != 'cancelled'`);

  const [{ revenueThisMonth }] = await db
    .select({
      revenueThisMonth: sql<string>`coalesce(sum(${customerOrdersTable.totalAmount}), 0)`,
    })
    .from(customerOrdersTable)
    .where(
      sql`date_trunc('month', ${customerOrdersTable.orderDate}) = date_trunc('month', current_date)`,
    );

  res.json(
    GetDashboardSummaryResponse.parse({
      totalCustomers,
      openCustomerOrders,
      runningProductionOrders,
      finishedToday,
      ngToday,
      runningMachines,
      stoppedMachines,
      pendingDeliveries,
      outstandingReceivables: Number(outstandingReceivables),
      revenueThisMonth: Number(revenueThisMonth),
    }),
  );
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const recent = await db
    .select({
      id: customerOrdersTable.id,
      poNumber: customerOrdersTable.poNumber,
      orderDate: customerOrdersTable.orderDate,
      status: customerOrdersTable.status,
      customerName: customersTable.name,
    })
    .from(customerOrdersTable)
    .leftJoin(customersTable, eq(customersTable.id, customerOrdersTable.customerId))
    .orderBy(sql`${customerOrdersTable.createdAt} desc`)
    .limit(10);

  const items = recent.map((o) => ({
    id: `co-${o.id}`,
    kind: "customer_order",
    message: `Đơn ${o.poNumber} - ${o.customerName ?? ""} - Trạng thái: ${o.status}`,
    timestamp: o.orderDate,
  }));
  res.json(GetRecentActivityResponse.parse(items));
});

router.get("/dashboard/production-by-machine", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      machineId: machinesTable.id,
      machineCode: machinesTable.code,
      okCount: sql<number>`coalesce(sum(${productionOrdersTable.okQty}), 0)::int`,
      ngCount: sql<number>`coalesce(sum(${productionOrdersTable.ngQty}), 0)::int`,
    })
    .from(machinesTable)
    .leftJoin(productionOrdersTable, eq(productionOrdersTable.machineId, machinesTable.id))
    .groupBy(machinesTable.id, machinesTable.code)
    .orderBy(machinesTable.id);

  res.json(GetProductionByMachineResponse.parse(rows));
});

export default router;
