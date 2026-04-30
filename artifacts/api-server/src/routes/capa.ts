import { Router, type IRouter } from "express";
import { eq, and, gte, lte, or } from "drizzle-orm";
import { db, customerOrdersTable, cycleTimeMastersTable, machinesTable } from "@workspace/db";
import { CalculateCapaBody } from "@workspace/api-zod";

const router: IRouter = Router();

// Helper: days in a month string "YYYY-MM"
function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

// Group by machine tonnage
interface LineDetail {
  orderNo: string;
  productName: string;
  quantity: number;
  cavity: number;
  cycleTimeSeconds: number;
  requiredHours: number;
  hasCT: boolean;
  noCTWarning?: string;
}

interface TonGroup {
  machineTon: number;
  requiredHours: number;
  lines: LineDetail[];
}

router.post("/capa/calculate", async (req, res): Promise<void> => {
  const parsed = CalculateCapaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const {
    month,
    workingDays,
    shiftsPerDay,
    hoursPerShift,
    downtimePercent,
    setupHoursPerOrder,
    includeForecasts,
    customerId,
    machineTon: filterTon,
  } = parsed.data;

  // Date range for the month
  const [y, m] = month.split("-").map(Number);
  const monthStart = new Date(y, m - 1, 1);
  const monthEnd = new Date(y, m, 0, 23, 59, 59);

  // Available hours per machine ton group
  const availableHours =
    workingDays * shiftsPerDay * hoursPerShift * (1 - downtimePercent / 100);

  // Load orders for the month
  const orderConds = [
    gte(customerOrdersTable.dueDate, monthStart),
    lte(customerOrdersTable.dueDate, monthEnd),
  ] as any[];

  if (!includeForecasts) {
    orderConds.push(eq(customerOrdersTable.orderType, "confirmed"));
  }
  if (customerId) {
    orderConds.push(eq(customerOrdersTable.customerId, customerId));
  }
  // Only non-cancelled
  orderConds.push(
    or(
      eq(customerOrdersTable.status, "confirmed"),
      eq(customerOrdersTable.status, "in_production"),
      eq(customerOrdersTable.status, "partially_delivered"),
      eq(customerOrdersTable.status, "draft"),
      eq(customerOrdersTable.status, "pending"),
      includeForecasts ? eq(customerOrdersTable.orderType, "forecast") : eq(customerOrdersTable.status, "confirmed"),
    ),
  );

  const orders = await db
    .select()
    .from(customerOrdersTable)
    .where(and(...orderConds));

  // Load all effective CTs
  const effectiveCTs = await db
    .select()
    .from(cycleTimeMastersTable)
    .where(eq(cycleTimeMastersTable.status, "effective"));

  // Load machines to know which tonnages exist
  const machines = await db.select().from(machinesTable);
  const knownTons = [...new Set(machines.map((m) => m.tonnage))].sort((a, b) => a - b);

  // Build CT lookup: key = internalProductCode+machineTon or productId+machineTon
  function findCT(productId: number | null | undefined, internalCode: string | null | undefined, ton: number) {
    return effectiveCTs.find(
      (ct) =>
        ct.machineTon === ton &&
        (productId
          ? ct.productId === productId
          : ct.internalProductCode === internalCode),
    );
  }

  // Group order items by machine tonnage
  const tonMap: Map<number, TonGroup> = new Map();

  // Ensure all known machine tons are represented
  const activeTons = filterTon
    ? knownTons.filter((t) => t === filterTon)
    : knownTons.length > 0
      ? knownTons
      : [160, 260, 450];

  for (const ton of activeTons) {
    if (!tonMap.has(ton)) {
      tonMap.set(ton, { machineTon: ton, requiredHours: 0, lines: [] });
    }
  }

  for (const order of orders) {
    const items = (order.items as any[]) ?? [];
    for (const item of items) {
      const qty: number = item.quantity ?? 0;
      if (!qty) continue;

      const productName: string = item.productName ?? item.internalProductCode ?? "?";
      const internalCode: string | null = item.internalProductCode ?? null;

      // Find CT — try each machine ton from the order item's productionPlanning or try all
      // We check all tons for this product and pick the one with Effective CT
      let matched = false;

      for (const ton of activeTons) {
        const ct = findCT(item.productId, internalCode, ton);
        if (!ct) continue;

        const cavity = ct.cavity;
        const ctSec = Number(ct.cycleTimeSeconds);
        const reqHours = (qty / cavity) * ctSec / 3600 + setupHoursPerOrder;

        const group = tonMap.get(ton)!;
        group.requiredHours += reqHours;
        group.lines.push({
          orderNo: order.poNumber,
          productName,
          quantity: qty,
          cavity,
          cycleTimeSeconds: ctSec,
          requiredHours: reqHours,
          hasCT: true,
        });
        matched = true;
      }

      if (!matched) {
        // No CT found — add a warning line to the smallest known ton group
        const defaultTon = filterTon ?? activeTons[0] ?? 160;
        const group = tonMap.get(defaultTon) ?? { machineTon: defaultTon, requiredHours: 0, lines: [] };
        if (!tonMap.has(defaultTon)) tonMap.set(defaultTon, group);
        group.lines.push({
          orderNo: order.poNumber,
          productName,
          quantity: qty,
          cavity: 1,
          cycleTimeSeconds: 0,
          requiredHours: 0,
          hasCT: false,
          noCTWarning: `Không có Cycle Time hữu hiệu cho ${productName}`,
        });
      }
    }
  }

  // Build result
  const result = Array.from(tonMap.values()).map((g) => {
    const util = availableHours > 0 ? (g.requiredHours / availableHours) * 100 : 0;
    const overload = Math.max(0, g.requiredHours - availableHours);

    let status = "green";
    if (util > 100) status = "red";
    else if (util > 85) status = "yellow";

    let suggestedAction = "Bình thường";
    if (util > 100) suggestedAction = "Tăng ca / Chuyển máy / Chia lô / Gia công ngoài";
    else if (util > 85) suggestedAction = "Cân nhắc tăng ca";

    return {
      machineTon: g.machineTon,
      availableHours,
      requiredHours: Math.round(g.requiredHours * 100) / 100,
      utilizationPct: Math.round(util * 10) / 10,
      overloadHours: Math.round(overload * 100) / 100,
      status,
      suggestedAction,
      lineDetails: g.lines.map((l) => ({
        orderNo: l.orderNo,
        productName: l.productName,
        quantity: l.quantity,
        cavity: l.cavity,
        cycleTimeSeconds: l.cycleTimeSeconds,
        requiredHours: Math.round(l.requiredHours * 100) / 100,
        hasCT: l.hasCT,
        noCTWarning: l.noCTWarning,
      })),
    };
  });

  res.json(result);
});

export default router;
