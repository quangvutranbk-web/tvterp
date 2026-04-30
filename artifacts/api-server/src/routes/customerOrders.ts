import { Router, type IRouter } from "express";
import { eq, and, gte, lte, type SQL } from "drizzle-orm";
import { db, customerOrdersTable, customersTable } from "@workspace/db";
import * as XLSX from "xlsx";
import {
  CreateCustomerOrderBody,
  GetCustomerOrderParams,
  UpdateCustomerOrderParams,
  UpdateCustomerOrderBody,
  DeleteCustomerOrderParams,
  ListCustomerOrdersQueryParams,
  ListCustomerOrdersResponse,
  GetCustomerOrderResponse,
  ListCustomerOrdersResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

function calcTotal(items: { quantity: number; unitPrice: number }[]): number {
  return items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
}

router.get("/customer-orders", async (req, res): Promise<void> => {
  const q = ListCustomerOrdersQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.customerId) conds.push(eq(customerOrdersTable.customerId, q.data.customerId));
  if (q.data.status) conds.push(eq(customerOrdersTable.status, q.data.status));
  if (q.data.from) conds.push(gte(customerOrdersTable.orderDate, new Date(q.data.from)));
  if (q.data.to) conds.push(lte(customerOrdersTable.orderDate, new Date(q.data.to)));

  const rows = await db
    .select({
      id: customerOrdersTable.id,
      poNumber: customerOrdersTable.poNumber,
      customerId: customerOrdersTable.customerId,
      customerName: customersTable.name,
      orderDate: customerOrdersTable.orderDate,
      dueDate: customerOrdersTable.dueDate,
      status: customerOrdersTable.status,
      orderType: customerOrdersTable.orderType,
      forecastMonth: customerOrdersTable.forecastMonth,
      priority: customerOrdersTable.priority,
      totalAmount: customerOrdersTable.totalAmount,
      notes: customerOrdersTable.notes,
      items: customerOrdersTable.items,
      createdAt: customerOrdersTable.createdAt,
    })
    .from(customerOrdersTable)
    .leftJoin(customersTable, eq(customersTable.id, customerOrdersTable.customerId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(customerOrdersTable.id);

  res.json(
    ListCustomerOrdersResponse.parse(
      rows.map((r) => ({
        ...r,
        totalAmount: Number(r.totalAmount),
        customerName: r.customerName ?? "",
        items: r.items ?? [],
        orderType: r.orderType ?? "confirmed",
        forecastMonth: r.forecastMonth ?? null,
        priority: r.priority ?? "normal",
      })),
    ),
  );
});

router.post("/customer-orders", async (req, res): Promise<void> => {
  const parsed = CreateCustomerOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const total = calcTotal(parsed.data.items);
  const [row] = await db
    .insert(customerOrdersTable)
    .values({
      poNumber: parsed.data.poNumber,
      customerId: parsed.data.customerId,
      orderDate: new Date(parsed.data.orderDate),
      dueDate: new Date(parsed.data.dueDate),
      status: parsed.data.status,
      orderType: parsed.data.orderType ?? "confirmed",
      forecastMonth: parsed.data.forecastMonth ?? null,
      priority: parsed.data.priority ?? "normal",
      totalAmount: String(total),
      notes: parsed.data.notes ?? null,
      items: parsed.data.items,
    })
    .returning();
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.status(201).json(
    ListCustomerOrdersResponseItem.parse({
      id: row.id,
      poNumber: row.poNumber,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      orderDate: row.orderDate,
      dueDate: row.dueDate,
      status: row.status,
      orderType: row.orderType ?? "confirmed",
      forecastMonth: row.forecastMonth ?? null,
      priority: row.priority ?? "normal",
      totalAmount: Number(row.totalAmount),
      notes: row.notes,
      items: row.items ?? [],
      createdAt: row.createdAt,
    }),
  );
});

router.get("/customer-orders/:id", async (req, res): Promise<void> => {
  const p = GetCustomerOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(customerOrdersTable)
    .where(eq(customerOrdersTable.id, p.data.id));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy đơn hàng" });
    return;
  }
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.json(
    GetCustomerOrderResponse.parse({
      id: row.id,
      poNumber: row.poNumber,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      orderDate: row.orderDate,
      dueDate: row.dueDate,
      status: row.status,
      orderType: row.orderType ?? "confirmed",
      forecastMonth: row.forecastMonth ?? null,
      priority: row.priority ?? "normal",
      totalAmount: Number(row.totalAmount),
      notes: row.notes,
      items: row.items ?? [],
    }),
  );
});

router.patch("/customer-orders/:id", async (req, res): Promise<void> => {
  const p = UpdateCustomerOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateCustomerOrderBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const total = calcTotal(body.data.items);
  const [row] = await db
    .update(customerOrdersTable)
    .set({
      poNumber: body.data.poNumber,
      customerId: body.data.customerId,
      orderDate: new Date(body.data.orderDate),
      dueDate: new Date(body.data.dueDate),
      status: body.data.status,
      orderType: body.data.orderType ?? "confirmed",
      forecastMonth: body.data.forecastMonth ?? null,
      priority: body.data.priority ?? "normal",
      totalAmount: String(total),
      notes: body.data.notes ?? null,
      items: body.data.items,
    })
    .where(eq(customerOrdersTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy đơn hàng" });
    return;
  }
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.json(
    ListCustomerOrdersResponseItem.parse({
      id: row.id,
      poNumber: row.poNumber,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      orderDate: row.orderDate,
      dueDate: row.dueDate,
      status: row.status,
      orderType: row.orderType ?? "confirmed",
      forecastMonth: row.forecastMonth ?? null,
      priority: row.priority ?? "normal",
      totalAmount: Number(row.totalAmount),
      notes: row.notes,
      items: row.items ?? [],
      createdAt: row.createdAt,
    }),
  );
});

router.delete("/customer-orders/:id", async (req, res): Promise<void> => {
  const p = DeleteCustomerOrderParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(customerOrdersTable).where(eq(customerOrdersTable.id, p.data.id));
  res.sendStatus(204);
});

router.get("/customer-orders/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: customerOrdersTable.id,
      orderNumber: customerOrdersTable.poNumber,
      customerName: customersTable.name,
      orderDate: customerOrdersTable.orderDate,
      dueDate: customerOrdersTable.dueDate,
      status: customerOrdersTable.status,
      totalAmount: customerOrdersTable.totalAmount,
      notes: customerOrdersTable.notes,
    })
    .from(customerOrdersTable)
    .leftJoin(customersTable, eq(customerOrdersTable.customerId, customersTable.id))
    .orderBy(customerOrdersTable.id);
  const data = rows.map((r) => ({
    "Số đơn hàng": r.orderNumber,
    "Khách hàng": r.customerName ?? "",
    "Ngày đặt": r.orderDate ? new Date(r.orderDate).toLocaleDateString("vi-VN") : "",
    "Hạn giao": r.dueDate ? new Date(r.dueDate).toLocaleDateString("vi-VN") : "",
    "Trạng thái": r.status,
    "Tổng tiền": Number(r.totalAmount ?? 0),
    "Ghi chú": r.notes ?? "",
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Đơn hàng KH");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="don-hang-khach-hang.xlsx"');
  res.send(buf);
});

export default router;
