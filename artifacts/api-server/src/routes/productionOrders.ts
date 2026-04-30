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
} from "@workspace/api-zod";

const router: IRouter = Router();

type Joined = {
  id: number;
  code: string;
  customerOrderId: number | null;
  productId: number;
  productSku: string | null;
  productName: string | null;
  machineId: number | null;
  machineCode: string | null;
  moldId: number | null;
  workerId: number | null;
  targetQty: number;
  okQty: number;
  ngQty: number;
  status: string;
  startDate: Date;
  endDate: Date;
  notes: string | null;
  createdAt: Date;
};

function buildItem(r: Joined) {
  return {
    id: r.id,
    code: r.code,
    customerOrderId: r.customerOrderId,
    productId: r.productId,
    productSku: r.productSku ?? "",
    productName: r.productName ?? "",
    machineId: r.machineId,
    machineCode: r.machineCode,
    moldId: r.moldId,
    workerId: r.workerId,
    targetQty: r.targetQty,
    okQty: r.okQty,
    ngQty: r.ngQty,
    status: r.status,
    startDate: r.startDate,
    endDate: r.endDate,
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
  if (q.data.from) conds.push(gte(productionOrdersTable.startDate, new Date(q.data.from)));
  if (q.data.to) conds.push(lte(productionOrdersTable.endDate, new Date(q.data.to)));

  const rows = await db
    .select({
      id: productionOrdersTable.id,
      code: productionOrdersTable.code,
      customerOrderId: productionOrdersTable.customerOrderId,
      productId: productionOrdersTable.productId,
      productSku: productsTable.sku,
      productName: productsTable.name,
      machineId: productionOrdersTable.machineId,
      machineCode: machinesTable.code,
      moldId: productionOrdersTable.moldId,
      workerId: productionOrdersTable.workerId,
      targetQty: productionOrdersTable.targetQty,
      okQty: productionOrdersTable.okQty,
      ngQty: productionOrdersTable.ngQty,
      status: productionOrdersTable.status,
      startDate: productionOrdersTable.startDate,
      endDate: productionOrdersTable.endDate,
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
      productId: productionOrdersTable.productId,
      productSku: productsTable.sku,
      productName: productsTable.name,
      machineId: productionOrdersTable.machineId,
      machineCode: machinesTable.code,
      moldId: productionOrdersTable.moldId,
      workerId: productionOrdersTable.workerId,
      targetQty: productionOrdersTable.targetQty,
      okQty: productionOrdersTable.okQty,
      ngQty: productionOrdersTable.ngQty,
      status: productionOrdersTable.status,
      startDate: productionOrdersTable.startDate,
      endDate: productionOrdersTable.endDate,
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
      productId: parsed.data.productId,
      machineId: parsed.data.machineId ?? null,
      moldId: parsed.data.moldId ?? null,
      workerId: parsed.data.workerId ?? null,
      targetQty: parsed.data.targetQty,
      okQty: parsed.data.okQty,
      ngQty: parsed.data.ngQty,
      status: parsed.data.status,
      startDate: new Date(parsed.data.startDate),
      endDate: new Date(parsed.data.endDate),
      notes: parsed.data.notes ?? null,
    })
    .returning();
  const j = await fetchOne(row.id);
  res.status(201).json(GetProductionOrderResponse.parse(buildItem(j!)));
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
      productId: body.data.productId,
      machineId: body.data.machineId ?? null,
      moldId: body.data.moldId ?? null,
      workerId: body.data.workerId ?? null,
      targetQty: body.data.targetQty,
      okQty: body.data.okQty,
      ngQty: body.data.ngQty,
      status: body.data.status,
      startDate: new Date(body.data.startDate),
      endDate: new Date(body.data.endDate),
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

router.delete("/production-orders/:id", async (req, res): Promise<void> => {
  const p = DeleteProductionOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(productionOrdersTable).where(eq(productionOrdersTable.id, p.data.id));
  res.sendStatus(204);
});

router.get("/production-orders/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      orderCode: productionOrdersTable.code,
      productName: productsTable.name,
      productSku: productsTable.sku,
      targetQty: productionOrdersTable.targetQty,
      okQty: productionOrdersTable.okQty,
      machineName: machinesTable.name,
      startDate: productionOrdersTable.startDate,
      endDate: productionOrdersTable.endDate,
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
    "SL kế hoạch": r.targetQty,
    "SL OK": r.okQty ?? 0,
    "Máy": r.machineName ?? "",
    "Ngày bắt đầu": r.startDate ? new Date(r.startDate).toLocaleDateString("vi-VN") : "",
    "Ngày kết thúc": r.endDate ? new Date(r.endDate).toLocaleDateString("vi-VN") : "",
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

export default router;
