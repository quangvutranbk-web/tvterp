import { Router } from "express";

import { db, productionOrdersTable, productsTable, machinesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const DELAY_SUGGESTIONS = [
  "Tăng ca thêm giờ",
  "Chuyển sang máy dự phòng",
  "Đổi ca / bổ sung công nhân",
  "Chia đơn hàng sang máy khác",
  "Ưu tiên đơn hàng gấp",
  "Xem xét outsource nếu quá tải",
];

router.get("/", async (req, res): Promise<void> => {
  const { status, machineId } = req.query as Record<string, string>;

  const orders = await db.select().from(productionOrdersTable).where(
    status ? eq(productionOrdersTable.status, status) : undefined
  );

  const products = await db.select().from(productsTable);
  const machines = await db.select().from(machinesTable);
  const productMap = Object.fromEntries(products.map((p) => [p.id, p]));
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m]));

  const filtered = machineId
    ? orders.filter((o) => o.machineId === Number(machineId))
    : orders;

  const result = filtered.map((order) => {
    const plannedQty = order.plannedQty ?? 0;
    const actualQty = order.okQty ?? 0;
    const remainingQty = Math.max(plannedQty - actualQty, 0);
    const completionPct = plannedQty > 0 ? Math.round((actualQty / plannedQty) * 100) : 0;

    let planStatus = "on_track";
    let needsOvertime = false;
    let suggestions: string[] = [];

    if (order.status === "completed") {
      planStatus = "completed";
    } else if (completionPct >= 105) {
      planStatus = "ahead";
    } else if (completionPct < 80 && order.status === "running") {
      planStatus = "behind";
      needsOvertime = true;
      suggestions = DELAY_SUGGESTIONS;
    } else if (completionPct < 100 && (order.status === "released" || order.status === "draft")) {
      planStatus = "not_started";
    }

    return {
      id: order.id,
      productionOrderNo: order.code,
      productName: order.productId ? productMap[order.productId]?.name ?? null : null,
      machineName: order.machineId ? machineMap[order.machineId]?.name ?? null : null,
      plannedStart: order.plannedStart ? order.plannedStart.toISOString() : null,
      plannedEnd: order.plannedEnd ? order.plannedEnd.toISOString() : null,
      actualStart: order.status === "running" ? order.plannedStart?.toISOString() ?? null : null,
      actualEnd: order.status === "completed" ? order.plannedEnd?.toISOString() ?? null : null,
      plannedQty,
      actualQty,
      remainingQty,
      completionPct,
      planStatus,
      needsOvertime,
      suggestions,
    };
  });

  res.json(result);
});

export default router;
