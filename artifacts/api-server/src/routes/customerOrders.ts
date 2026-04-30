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
  ImportCustomerOrdersBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function calcTotal(items: { quantity: number; unitPrice: number }[]): number {
  return items.reduce((sum, it) => sum + it.quantity * it.unitPrice, 0);
}

function mapOrderRow(row: any, customerName: string) {
  return {
    id: row.id,
    poNumber: row.poNumber,
    customerId: row.customerId,
    customerName,
    customerOrderNo: row.customerOrderNo ?? null,
    customerCode: row.customerCode ?? null,
    supplierCode: row.supplierCode ?? null,
    model: row.model ?? null,
    customerAddress: row.customerAddress ?? null,
    supplierAddress: row.supplierAddress ?? null,
    customerPhone: row.customerPhone ?? null,
    supplierPhone: row.supplierPhone ?? null,
    customerContact: row.customerContact ?? null,
    supplierContact: row.supplierContact ?? null,
    customerPO: row.customerPO ?? null,
    deliveryPlace: row.deliveryPlace ?? null,
    paymentTerm: row.paymentTerm ?? null,
    currency: row.currency ?? "VND",
    taxRate: row.taxRate != null ? Number(row.taxRate) : null,
    orderDate: row.orderDate,
    dueDate: row.dueDate,
    status: row.status,
    orderType: row.orderType ?? "confirmed",
    forecastMonth: row.forecastMonth ?? null,
    priority: row.priority ?? "normal",
    totalAmount: Number(row.totalAmount),
    notes: row.notes ?? null,
    items: row.items ?? [],
    createdAt: row.createdAt,
  };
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
    .select()
    .from(customerOrdersTable)
    .leftJoin(customersTable, eq(customersTable.id, customerOrdersTable.customerId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(customerOrdersTable.id);

  res.json(
    ListCustomerOrdersResponse.parse(
      rows.map((r) => mapOrderRow(r.customer_orders, r.customers?.name ?? "")),
    ),
  );
});

router.post("/customer-orders/import", async (req, res): Promise<void> => {
  const parsed = ImportCustomerOrdersBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const errors: string[] = [];
  let imported = 0;
  for (const row of parsed.data.rows) {
    try {
      const total = calcTotal(row.items);
      await db.insert(customerOrdersTable).values({
        poNumber: row.poNumber,
        customerId: row.customerId,
        customerOrderNo: row.customerOrderNo ?? null,
        customerCode: row.customerCode ?? null,
        supplierCode: row.supplierCode ?? null,
        model: row.model ?? null,
        customerAddress: row.customerAddress ?? null,
        supplierAddress: row.supplierAddress ?? null,
        customerPhone: row.customerPhone ?? null,
        supplierPhone: row.supplierPhone ?? null,
        customerContact: row.customerContact ?? null,
        supplierContact: row.supplierContact ?? null,
        customerPO: row.customerPO ?? null,
        deliveryPlace: row.deliveryPlace ?? null,
        paymentTerm: row.paymentTerm ?? null,
        currency: row.currency ?? "VND",
        taxRate: row.taxRate != null ? String(row.taxRate) : "0",
        orderDate: new Date(row.orderDate),
        dueDate: new Date(row.dueDate),
        status: row.status,
        orderType: row.orderType ?? "confirmed",
        forecastMonth: row.forecastMonth ?? null,
        priority: row.priority ?? "normal",
        totalAmount: String(total),
        notes: row.notes ?? null,
        items: row.items as any,
      }).onConflictDoNothing();
      imported++;
    } catch (e: any) {
      errors.push(`${row.poNumber}: ${e.message}`);
    }
  }
  res.json({ imported, errors });
});

router.get("/customer-orders/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(customerOrdersTable)
    .leftJoin(customersTable, eq(customerOrdersTable.customerId, customersTable.id))
    .orderBy(customerOrdersTable.id);
  const data = rows.map((r) => ({
    "Số PO hệ thống": r.customer_orders.poNumber,
    "Số PO khách hàng": r.customer_orders.customerOrderNo ?? "",
    "Khách hàng": r.customers?.name ?? "",
    "Mã KH": r.customer_orders.customerCode ?? "",
    "Mã NCC": r.customer_orders.supplierCode ?? "",
    "Model": r.customer_orders.model ?? "",
    "Người liên hệ KH": r.customer_orders.customerContact ?? "",
    "Điện thoại KH": r.customer_orders.customerPhone ?? "",
    "Ngày đặt": r.customer_orders.orderDate ? new Date(r.customer_orders.orderDate).toLocaleDateString("vi-VN") : "",
    "Hạn giao": r.customer_orders.dueDate ? new Date(r.customer_orders.dueDate).toLocaleDateString("vi-VN") : "",
    "Trạng thái": r.customer_orders.status,
    "Ưu tiên": r.customer_orders.priority,
    "Đồng tiền": r.customer_orders.currency ?? "VND",
    "Thuế (%)": Number(r.customer_orders.taxRate ?? 0),
    "Tổng tiền": Number(r.customer_orders.totalAmount ?? 0),
    "Điều kiện TT": r.customer_orders.paymentTerm ?? "",
    "Địa điểm giao": r.customer_orders.deliveryPlace ?? "",
    "Ghi chú": r.customer_orders.notes ?? "",
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Đơn hàng KH");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="don-hang-khach-hang.xlsx"');
  res.send(buf);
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
      customerOrderNo: parsed.data.customerOrderNo ?? null,
      customerCode: parsed.data.customerCode ?? null,
      supplierCode: parsed.data.supplierCode ?? null,
      model: parsed.data.model ?? null,
      customerAddress: parsed.data.customerAddress ?? null,
      supplierAddress: parsed.data.supplierAddress ?? null,
      customerPhone: parsed.data.customerPhone ?? null,
      supplierPhone: parsed.data.supplierPhone ?? null,
      customerContact: parsed.data.customerContact ?? null,
      supplierContact: parsed.data.supplierContact ?? null,
      customerPO: parsed.data.customerPO ?? null,
      deliveryPlace: parsed.data.deliveryPlace ?? null,
      paymentTerm: parsed.data.paymentTerm ?? null,
      currency: parsed.data.currency ?? "VND",
      taxRate: parsed.data.taxRate != null ? String(parsed.data.taxRate) : "0",
      orderDate: new Date(parsed.data.orderDate),
      dueDate: new Date(parsed.data.dueDate),
      status: parsed.data.status,
      orderType: parsed.data.orderType ?? "confirmed",
      forecastMonth: parsed.data.forecastMonth ?? null,
      priority: parsed.data.priority ?? "normal",
      totalAmount: String(total),
      notes: parsed.data.notes ?? null,
      items: parsed.data.items as any,
    })
    .returning();
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.status(201).json(
    ListCustomerOrdersResponseItem.parse(mapOrderRow(row, cust?.name ?? "")),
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
    GetCustomerOrderResponse.parse(mapOrderRow(row, cust?.name ?? "")),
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
      customerOrderNo: body.data.customerOrderNo ?? null,
      customerCode: body.data.customerCode ?? null,
      supplierCode: body.data.supplierCode ?? null,
      model: body.data.model ?? null,
      customerAddress: body.data.customerAddress ?? null,
      supplierAddress: body.data.supplierAddress ?? null,
      customerPhone: body.data.customerPhone ?? null,
      supplierPhone: body.data.supplierPhone ?? null,
      customerContact: body.data.customerContact ?? null,
      supplierContact: body.data.supplierContact ?? null,
      customerPO: body.data.customerPO ?? null,
      deliveryPlace: body.data.deliveryPlace ?? null,
      paymentTerm: body.data.paymentTerm ?? null,
      currency: body.data.currency ?? "VND",
      taxRate: body.data.taxRate != null ? String(body.data.taxRate) : "0",
      orderDate: new Date(body.data.orderDate),
      dueDate: new Date(body.data.dueDate),
      status: body.data.status,
      orderType: body.data.orderType ?? "confirmed",
      forecastMonth: body.data.forecastMonth ?? null,
      priority: body.data.priority ?? "normal",
      totalAmount: String(total),
      notes: body.data.notes ?? null,
      items: body.data.items as any,
    })
    .where(eq(customerOrdersTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy đơn hàng" });
    return;
  }
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.json(
    ListCustomerOrdersResponseItem.parse(mapOrderRow(row, cust?.name ?? "")),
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

export default router;
