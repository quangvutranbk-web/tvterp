import { Router, type IRouter } from "express";
import { eq, and, gte, lte, type SQL } from "drizzle-orm";
import {
  db,
  productionOrdersTable,
  productsTable,
  machinesTable,
  machineRuntimeTable,
} from "@workspace/db";
import * as XLSX from "xlsx";
import {
  CreateProductionOrderBody,
  GetProductionOrderParams,
  UpdateProductionOrderParams,
  UpdateProductionOrderBody,
  DeleteProductionOrderParams,
  ListProductionOrdersQueryParams,
  ListProductionOrdersResponse,
  GetProductionOrderResponse,
  ReleaseProductionOrderParams,
  ReleaseProductionOrderBody,
  ReleaseProductionOrderResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

type Joined = {
  id: number;
  code: string;
  customerOrderId: number | null;
  customerOrderNo: string | null;
  customerPo: string | null;
  productId: number;
  productSku: string | null;
  productName: string | null;
  internalProductCode: string | null;
  customerProductCode: string | null;
  machineId: number | null;
  machineCode: string | null;
  moldId: number | null;
  workerId: number | null;
  plannedQty: number;
  okQty: number;
  ngQty: number;
  shift: string | null;
  status: string;
  plannedStart: Date;
  plannedEnd: Date;
  bomSnapshot: unknown;
  cycleTimeSnapshot: string | null;
  approvedBy: string | null;
  approvedAt: Date | null;
  notes: string | null;
  createdAt: Date;
};

function buildItem(r: Joined) {
  return {
    id: r.id,
    code: r.code,
    customerOrderId: r.customerOrderId,
    customerOrderNo: r.customerOrderNo,
    customerPo: r.customerPo,
    productId: r.productId,
    productSku: r.productSku ?? "",
    productName: r.productName ?? "",
    internalProductCode: r.internalProductCode,
    customerProductCode: r.customerProductCode,
    machineId: r.machineId,
    machineCode: r.machineCode,
    moldId: r.moldId,
    workerId: r.workerId,
    plannedQty: r.plannedQty,
    okQty: r.okQty,
    ngQty: r.ngQty,
    shift: r.shift,
    status: r.status,
    plannedStart: r.plannedStart,
    plannedEnd: r.plannedEnd,
    bomSnapshot: (r.bomSnapshot as any[]) ?? [],
    cycleTimeSnapshot: r.cycleTimeSnapshot ? Number(r.cycleTimeSnapshot) : null,
    approvedBy: r.approvedBy,
    approvedAt: r.approvedAt,
    notes: r.notes,
    createdAt: r.createdAt,
  };
}

router.get("/production-orders", async (req, res): Promise<void> => {
  const q = ListProductionOrdersQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.machineId) conds.push(eq(productionOrdersTable.machineId, q.data.machineId));
  if (q.data.status) conds.push(eq(productionOrdersTable.status, q.data.status));
  if (q.data.from) conds.push(gte(productionOrdersTable.plannedStart, new Date(q.data.from)));
  if (q.data.to) conds.push(lte(productionOrdersTable.plannedEnd, new Date(q.data.to)));

  const rows = await db
    .select({
      id: productionOrdersTable.id,
      code: productionOrdersTable.code,
      customerOrderId: productionOrdersTable.customerOrderId,
      customerOrderNo: productionOrdersTable.customerOrderNo,
      customerPo: productionOrdersTable.customerPo,
      productId: productionOrdersTable.productId,
      productSku: productsTable.sku,
      productName: productsTable.name,
      internalProductCode: productionOrdersTable.internalProductCode,
      customerProductCode: productionOrdersTable.customerProductCode,
      machineId: productionOrdersTable.machineId,
      machineCode: machinesTable.code,
      moldId: productionOrdersTable.moldId,
      workerId: productionOrdersTable.workerId,
      plannedQty: productionOrdersTable.plannedQty,
      okQty: productionOrdersTable.okQty,
      ngQty: productionOrdersTable.ngQty,
      shift: productionOrdersTable.shift,
      status: productionOrdersTable.status,
      plannedStart: productionOrdersTable.plannedStart,
      plannedEnd: productionOrdersTable.plannedEnd,
      bomSnapshot: productionOrdersTable.bomSnapshot,
      cycleTimeSnapshot: productionOrdersTable.cycleTimeSnapshot,
      approvedBy: productionOrdersTable.approvedBy,
      approvedAt: productionOrdersTable.approvedAt,
      notes: productionOrdersTable.notes,
      createdAt: productionOrdersTable.createdAt,
    })
    .from(productionOrdersTable)
    .leftJoin(productsTable, eq(productsTable.id, productionOrdersTable.productId))
    .leftJoin(machinesTable, eq(machinesTable.id, productionOrdersTable.machineId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(productionOrdersTable.id);

  res.json(ListProductionOrdersResponse.parse(rows.map(buildItem)));
});

async function fetchOne(id: number): Promise<Joined | undefined> {
  const [row] = await db
    .select({
      id: productionOrdersTable.id,
      code: productionOrdersTable.code,
      customerOrderId: productionOrdersTable.customerOrderId,
      customerOrderNo: productionOrdersTable.customerOrderNo,
      customerPo: productionOrdersTable.customerPo,
      productId: productionOrdersTable.productId,
      productSku: productsTable.sku,
      productName: productsTable.name,
      internalProductCode: productionOrdersTable.internalProductCode,
      customerProductCode: productionOrdersTable.customerProductCode,
      machineId: productionOrdersTable.machineId,
      machineCode: machinesTable.code,
      moldId: productionOrdersTable.moldId,
      workerId: productionOrdersTable.workerId,
      plannedQty: productionOrdersTable.plannedQty,
      okQty: productionOrdersTable.okQty,
      ngQty: productionOrdersTable.ngQty,
      shift: productionOrdersTable.shift,
      status: productionOrdersTable.status,
      plannedStart: productionOrdersTable.plannedStart,
      plannedEnd: productionOrdersTable.plannedEnd,
      bomSnapshot: productionOrdersTable.bomSnapshot,
      cycleTimeSnapshot: productionOrdersTable.cycleTimeSnapshot,
      approvedBy: productionOrdersTable.approvedBy,
      approvedAt: productionOrdersTable.approvedAt,
      notes: productionOrdersTable.notes,
      createdAt: productionOrdersTable.createdAt,
    })
    .from(productionOrdersTable)
    .leftJoin(productsTable, eq(productsTable.id, productionOrdersTable.productId))
    .leftJoin(machinesTable, eq(machinesTable.id, productionOrdersTable.machineId))
    .where(eq(productionOrdersTable.id, id));
  return row;
}

router.post("/production-orders", async (req, res): Promise<void> => {
  const parsed = CreateProductionOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(productionOrdersTable)
    .values({
      code: parsed.data.code,
      customerOrderId: parsed.data.customerOrderId ?? null,
      customerOrderNo: parsed.data.customerOrderNo ?? null,
      customerPo: parsed.data.customerPo ?? null,
      productId: parsed.data.productId,
      internalProductCode: parsed.data.internalProductCode ?? null,
      customerProductCode: parsed.data.customerProductCode ?? null,
      machineId: parsed.data.machineId ?? null,
      moldId: parsed.data.moldId ?? null,
      workerId: parsed.data.workerId ?? null,
      plannedQty: parsed.data.plannedQty,
      okQty: parsed.data.okQty,
      ngQty: parsed.data.ngQty,
      shift: parsed.data.shift ?? null,
      status: parsed.data.status,
      plannedStart: new Date(parsed.data.plannedStart),
      plannedEnd: new Date(parsed.data.plannedEnd),
      notes: parsed.data.notes ?? null,
    })
    .returning();
  const j = await fetchOne(row.id);
  res.status(201).json(GetProductionOrderResponse.parse(buildItem(j!)));
});

router.get("/production-orders/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      orderCode: productionOrdersTable.code,
      productName: productsTable.name,
      productSku: productsTable.sku,
      plannedQty: productionOrdersTable.plannedQty,
      okQty: productionOrdersTable.okQty,
      machineName: machinesTable.name,
      plannedStart: productionOrdersTable.plannedStart,
      plannedEnd: productionOrdersTable.plannedEnd,
      status: productionOrdersTable.status,
    })
    .from(productionOrdersTable)
    .leftJoin(productsTable, eq(productionOrdersTable.productId, productsTable.id))
    .leftJoin(machinesTable, eq(productionOrdersTable.machineId, machinesTable.id))
    .orderBy(productionOrdersTable.id);
  const data = rows.map((r) => ({
    "Mã lệnh SX": r.orderCode,
    "Sản phẩm": r.productName ?? "",
    "Mã SKU": r.productSku ?? "",
    "SL kế hoạch": r.plannedQty,
    "SL OK": r.okQty ?? 0,
    "Máy": r.machineName ?? "",
    "Bắt đầu": r.plannedStart ? new Date(r.plannedStart).toLocaleDateString("vi-VN") : "",
    "Kết thúc": r.plannedEnd ? new Date(r.plannedEnd).toLocaleDateString("vi-VN") : "",
    "Trạng thái": r.status,
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Lệnh SX");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="lenh-san-xuat.xlsx"');
  res.send(buf);
});

router.get("/production-orders/:id", async (req, res): Promise<void> => {
  const p = GetProductionOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const j = await fetchOne(p.data.id);
  if (!j) {
    res.status(404).json({ error: "Không tìm thấy lệnh sản xuất" });
    return;
  }
  res.json(GetProductionOrderResponse.parse(buildItem(j)));
});

router.patch("/production-orders/:id", async (req, res): Promise<void> => {
  const p = UpdateProductionOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateProductionOrderBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(productionOrdersTable)
    .set({
      code: body.data.code,
      customerOrderId: body.data.customerOrderId ?? null,
      customerOrderNo: body.data.customerOrderNo ?? null,
      customerPo: body.data.customerPo ?? null,
      productId: body.data.productId,
      internalProductCode: body.data.internalProductCode ?? null,
      customerProductCode: body.data.customerProductCode ?? null,
      machineId: body.data.machineId ?? null,
      moldId: body.data.moldId ?? null,
      workerId: body.data.workerId ?? null,
      plannedQty: body.data.plannedQty,
      okQty: body.data.okQty,
      ngQty: body.data.ngQty,
      shift: body.data.shift ?? null,
      status: body.data.status,
      plannedStart: new Date(body.data.plannedStart),
      plannedEnd: new Date(body.data.plannedEnd),
      notes: body.data.notes ?? null,
    })
    .where(eq(productionOrdersTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy lệnh sản xuất" });
    return;
  }
  if (row.machineId) {
    if (body.data.status === "running") {
      await db
        .update(machinesTable)
        .set({ status: "running" })
        .where(eq(machinesTable.id, row.machineId));
      await db
        .insert(machineRuntimeTable)
        .values({
          machineId: row.machineId,
          currentProductionOrderId: row.id,
          status: "running",
          okQty: row.okQty,
          ngQty: row.ngQty,
          lastUpdate: new Date(),
        })
        .onConflictDoUpdate({
          target: machineRuntimeTable.machineId,
          set: {
            currentProductionOrderId: row.id,
            status: "running",
            okQty: row.okQty,
            ngQty: row.ngQty,
            lastUpdate: new Date(),
          },
        });
    } else if (body.data.status === "completed" || body.data.status === "cancelled") {
      await db
        .update(machinesTable)
        .set({ status: "idle" })
        .where(eq(machinesTable.id, row.machineId));
      await db
        .update(machineRuntimeTable)
        .set({ currentProductionOrderId: null, status: "idle" })
        .where(eq(machineRuntimeTable.machineId, row.machineId));
    }
  }
  const j = await fetchOne(row.id);
  res.json(GetProductionOrderResponse.parse(buildItem(j!)));
});

router.post("/production-orders/:id/release", async (req, res): Promise<void> => {
  const p = ReleaseProductionOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = ReleaseProductionOrderBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const existing = await fetchOne(p.data.id);
  if (!existing) {
    res.status(404).json({ error: "Không tìm thấy lệnh sản xuất" });
    return;
  }
  if (existing.status !== "draft") {
    res.status(400).json({ error: "Chỉ có thể phát hành lệnh ở trạng thái Draft" });
    return;
  }
  const [row] = await db
    .update(productionOrdersTable)
    .set({
      status: "released",
      approvedBy: body.data.approvedBy,
      approvedAt: new Date(),
    })
    .where(eq(productionOrdersTable.id, p.data.id))
    .returning();
  const j = await fetchOne(row.id);
  res.json(ReleaseProductionOrderResponse.parse(buildItem(j!)));
});

router.delete("/production-orders/:id", async (req, res): Promise<void> => {
  const p = DeleteProductionOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(productionOrdersTable).where(eq(productionOrdersTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
