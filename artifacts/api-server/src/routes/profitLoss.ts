import { Router, type IRouter } from "express";
import { db, productionOrdersTable, productsTable, machinesTable, materialsTable, customerOrdersTable, costConfigsTable, machineLoansTable } from "@workspace/db";
import { GetProfitLossResponse } from "@workspace/api-zod";
import type { CustomerOrderItemRow, BomItem } from "@workspace/db";

const router: IRouter = Router();

router.get("/profit-loss", async (req, res): Promise<void> => {
  const { period } = req.query as { period?: string };

  const [products, machines, materials, orders, customerOrders, configs, loans] = await Promise.all([
    db.select().from(productsTable),
    db.select().from(machinesTable),
    db.select().from(materialsTable),
    db.select().from(productionOrdersTable),
    db.select().from(customerOrdersTable),
    db.select().from(costConfigsTable).limit(1),
    db.select().from(machineLoansTable),
  ]);

  const config = configs[0] ?? { laborCostPerHour: "50000", overheadPercent: "10", workingHoursPerMonth: 200 };
  const laborCostPerHour = parseFloat(String(config.laborCostPerHour));
  const overheadPercent = parseFloat(String(config.overheadPercent));
  const workingHoursPerMonth = Number(config.workingHoursPerMonth);

  const productById = new Map(products.map((p) => [p.id, p]));
  const machineById = new Map(machines.map((m) => [m.id, m]));
  const materialById = new Map(materials.map((m) => [m.id, m]));
  const coById = new Map(customerOrders.map((co) => [co.id, co]));

  const loansByMachineId = new Map<number, typeof loans>();
  for (const loan of loans) {
    const arr = loansByMachineId.get(loan.machineId) ?? [];
    arr.push(loan);
    loansByMachineId.set(loan.machineId, arr);
  }

  let filteredOrders = orders;
  if (period) {
    const [yr, mo] = period.split("-").map(Number);
    filteredOrders = orders.filter((o) => {
      const d = new Date(o.plannedStart);
      return d.getFullYear() === yr && d.getMonth() + 1 === mo;
    });
  }

  const orderRows = filteredOrders.map((o) => {
    const product = productById.get(o.productId);
    const machine = o.machineId ? machineById.get(o.machineId) : undefined;
    const co = o.customerOrderId ? coById.get(o.customerOrderId) : undefined;

    const okQty = o.okQty ?? 0;
    const cycleTimeSec = product?.cycleTimeSec ?? 30;
    const cavities = product?.cavities ?? 1;
    const machineHours = cavities > 0 ? (okQty / cavities) * cycleTimeSec / 3600 : 0;

    const bom: BomItem[] = (product?.bom ?? []) as BomItem[];
    let materialCost = 0;
    for (const item of bom) {
      const mat = materialById.get(item.materialId);
      if (mat) {
        const scrap = item.scrapRate ?? 0;
        const usedQty = okQty * item.quantity * (1 + scrap / 100);
        materialCost += usedQty * parseFloat(String(mat.unitPrice));
      }
    }

    const laborCost = machineHours * laborCostPerHour;

    let depreciationCost = 0;
    if (machine) {
      let dph = machine.depreciationPerHour != null ? parseFloat(String(machine.depreciationPerHour)) : null;
      if (!dph || dph === 0) {
        const purchasePrice = parseFloat(String(machine.purchasePrice));
        const usefulLifeYears = machine.usefulLifeYears ?? 10;
        const monthlyDep = purchasePrice / Math.max(usefulLifeYears, 1) / 12;
        dph = workingHoursPerMonth > 0 ? monthlyDep / workingHoursPerMonth : 0;
      }
      depreciationCost = machineHours * dph;
    }
    const machineCost = depreciationCost;

    let financingCost = 0;
    if (machine) {
      const machineLoans = loansByMachineId.get(machine.id) ?? [];
      for (const loan of machineLoans) {
        const monthlyPayment = parseFloat(String(loan.monthlyPayment));
        const financingPerHour = workingHoursPerMonth > 0 ? monthlyPayment / workingHoursPerMonth : 0;
        financingCost += machineHours * financingPerHour;
      }
    }

    const baseForOverhead = materialCost + laborCost + machineCost;
    const overheadCost = baseForOverhead * overheadPercent / 100;

    const totalCost = materialCost + laborCost + machineCost + depreciationCost + financingCost + overheadCost;

    let revenue = 0;
    if (co) {
      const items: CustomerOrderItemRow[] = (co.items ?? []) as CustomerOrderItemRow[];
      const item = items.find((it) => it.productId === o.productId);
      if (item) {
        revenue = item.unitPrice * okQty;
      }
    }

    const profit = revenue - totalCost;
    const profitMargin = revenue > 0 ? (profit / revenue) * 100 : 0;

    const month = new Date(o.plannedStart).toISOString().slice(0, 7);

    return {
      productionOrderId: o.id,
      productionCode: o.code,
      customerOrderId: o.customerOrderId ?? null,
      poNumber: co?.poNumber ?? null,
      productId: o.productId,
      productName: product?.name ?? "N/A",
      machineId: o.machineId ?? null,
      machineName: machine?.name ?? null,
      okQty,
      revenue: Math.round(revenue),
      materialCost: Math.round(materialCost),
      laborCost: Math.round(laborCost),
      machineCost: Math.round(machineCost),
      depreciationCost: Math.round(depreciationCost),
      financingCost: Math.round(financingCost),
      overheadCost: Math.round(overheadCost),
      totalCost: Math.round(totalCost),
      profit: Math.round(profit),
      profitMargin: Math.round(profitMargin * 10) / 10,
      month,
    };
  });

  const summary = {
    totalRevenue: orderRows.reduce((s, r) => s + r.revenue, 0),
    totalCost: orderRows.reduce((s, r) => s + r.totalCost, 0),
    totalProfit: orderRows.reduce((s, r) => s + r.profit, 0),
    profitMargin: 0,
  };
  summary.profitMargin = summary.totalRevenue > 0
    ? Math.round((summary.totalProfit / summary.totalRevenue) * 1000) / 10
    : 0;

  const byProductMap = new Map<number, { productId: number; productName: string; revenue: number; totalCost: number; profit: number }>();
  for (const r of orderRows) {
    const existing = byProductMap.get(r.productId) ?? { productId: r.productId, productName: r.productName, revenue: 0, totalCost: 0, profit: 0 };
    existing.revenue += r.revenue;
    existing.totalCost += r.totalCost;
    existing.profit += r.profit;
    byProductMap.set(r.productId, existing);
  }
  const byProduct = Array.from(byProductMap.values()).map((p) => ({
    ...p,
    profitMargin: p.revenue > 0 ? Math.round((p.profit / p.revenue) * 1000) / 10 : 0,
  }));

  const byMachineMap = new Map<number, { machineId: number; machineName: string; totalCost: number; depreciationCost: number; financingCost: number }>();
  for (const r of orderRows) {
    if (r.machineId == null) continue;
    const existing = byMachineMap.get(r.machineId) ?? { machineId: r.machineId, machineName: r.machineName ?? "", totalCost: 0, depreciationCost: 0, financingCost: 0 };
    existing.totalCost += r.totalCost;
    existing.depreciationCost += r.depreciationCost;
    existing.financingCost += r.financingCost;
    byMachineMap.set(r.machineId, existing);
  }
  const byMachine = Array.from(byMachineMap.values());

  const monthlyTrendMap = new Map<string, { month: string; revenue: number; cost: number; profit: number }>();
  for (const r of orderRows) {
    const existing = monthlyTrendMap.get(r.month) ?? { month: r.month, revenue: 0, cost: 0, profit: 0 };
    existing.revenue += r.revenue;
    existing.cost += r.totalCost;
    existing.profit += r.profit;
    monthlyTrendMap.set(r.month, existing);
  }
  const monthlyTrend = Array.from(monthlyTrendMap.values()).sort((a, b) => a.month.localeCompare(b.month));

  const report = { summary, orders: orderRows, byProduct, byMachine, monthlyTrend };
  res.json(GetProfitLossResponse.parse(report));
});

export default router;
