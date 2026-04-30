import { Router, type IRouter } from "express";
import { eq, and, gte, lte, type SQL } from "drizzle-orm";
import { db, receivablesTable, customersTable } from "@workspace/db";
import * as XLSX from "xlsx";
import {
  CreateReceivableBody,
  UpdateReceivableParams,
  UpdateReceivableBody,
  DeleteReceivableParams,
  ListReceivablesQueryParams,
  ListReceivablesResponse,
  ListReceivablesResponseItem,
} from "@workspace/api-zod";

const router: IRouter = Router();

function deriveStatus(amount: number, paid: number, dueDate: Date, status: string): string {
  if (status === "cancelled") return "cancelled";
  if (paid >= amount && amount > 0) return "paid";
  if (paid > 0 && paid < amount) return "partial";
  if (dueDate < new Date() && paid < amount) return "overdue";
  return "unpaid";
}

router.get("/receivables", async (req, res): Promise<void> => {
  const q = ListReceivablesQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.customerId) conds.push(eq(receivablesTable.customerId, q.data.customerId));
  if (q.data.status) conds.push(eq(receivablesTable.status, q.data.status));
  if (q.data.from) conds.push(gte(receivablesTable.issueDate, new Date(q.data.from)));
  if (q.data.to) conds.push(lte(receivablesTable.issueDate, new Date(q.data.to)));

  const rows = await db
    .select({
      id: receivablesTable.id,
      invoiceNumber: receivablesTable.invoiceNumber,
      customerOrderId: receivablesTable.customerOrderId,
      customerId: receivablesTable.customerId,
      customerName: customersTable.name,
      amount: receivablesTable.amount,
      paidAmount: receivablesTable.paidAmount,
      issueDate: receivablesTable.issueDate,
      dueDate: receivablesTable.dueDate,
      status: receivablesTable.status,
      notes: receivablesTable.notes,
      createdAt: receivablesTable.createdAt,
    })
    .from(receivablesTable)
    .leftJoin(customersTable, eq(customersTable.id, receivablesTable.customerId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(receivablesTable.id);

  res.json(
    ListReceivablesResponse.parse(
      rows.map((r) => ({
        id: r.id,
        invoiceNumber: r.invoiceNumber,
        customerOrderId: r.customerOrderId,
        customerId: r.customerId,
        customerName: r.customerName ?? "",
        amount: Number(r.amount),
        paidAmount: Number(r.paidAmount),
        issueDate: r.issueDate,
        dueDate: r.dueDate,
        status: r.status,
        notes: r.notes,
        createdAt: r.createdAt,
      })),
    ),
  );
});

router.post("/receivables", async (req, res): Promise<void> => {
  const parsed = CreateReceivableBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const status = deriveStatus(parsed.data.amount, parsed.data.paidAmount, new Date(parsed.data.dueDate), parsed.data.status);
  const [row] = await db
    .insert(receivablesTable)
    .values({
      invoiceNumber: parsed.data.invoiceNumber,
      customerOrderId: parsed.data.customerOrderId ?? null,
      customerId: parsed.data.customerId,
      amount: String(parsed.data.amount),
      paidAmount: String(parsed.data.paidAmount),
      issueDate: new Date(parsed.data.issueDate),
      dueDate: new Date(parsed.data.dueDate),
      status,
      notes: parsed.data.notes ?? null,
    })
    .returning();
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.status(201).json(
    ListReceivablesResponseItem.parse({
      id: row.id,
      invoiceNumber: row.invoiceNumber,
      customerOrderId: row.customerOrderId,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      amount: Number(row.amount),
      paidAmount: Number(row.paidAmount),
      issueDate: row.issueDate,
      dueDate: row.dueDate,
      status: row.status,
      notes: row.notes,
      createdAt: row.createdAt,
    }),
  );
});

router.patch("/receivables/:id", async (req, res): Promise<void> => {
  const p = UpdateReceivableParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  const body = UpdateReceivableBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const status = deriveStatus(body.data.amount, body.data.paidAmount, new Date(body.data.dueDate), body.data.status);
  const [row] = await db
    .update(receivablesTable)
    .set({
      invoiceNumber: body.data.invoiceNumber,
      customerOrderId: body.data.customerOrderId ?? null,
      customerId: body.data.customerId,
      amount: String(body.data.amount),
      paidAmount: String(body.data.paidAmount),
      issueDate: new Date(body.data.issueDate),
      dueDate: new Date(body.data.dueDate),
      status,
      notes: body.data.notes ?? null,
    })
    .where(eq(receivablesTable.id, p.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy công nợ" });
    return;
  }
  const [cust] = await db.select().from(customersTable).where(eq(customersTable.id, row.customerId));
  res.json(
    ListReceivablesResponseItem.parse({
      id: row.id,
      invoiceNumber: row.invoiceNumber,
      customerOrderId: row.customerOrderId,
      customerId: row.customerId,
      customerName: cust?.name ?? "",
      amount: Number(row.amount),
      paidAmount: Number(row.paidAmount),
      issueDate: row.issueDate,
      dueDate: row.dueDate,
      status: row.status,
      notes: row.notes,
      createdAt: row.createdAt,
    }),
  );
});

router.delete("/receivables/:id", async (req, res): Promise<void> => {
  const p = DeleteReceivableParams.safeParse(req.params);
  if (!p.success) {
    res.status(400).json({ error: p.error.message });
    return;
  }
  await db.delete(receivablesTable).where(eq(receivablesTable.id, p.data.id));
  res.sendStatus(204);
});

router.get("/receivables/export", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      invoiceNumber: receivablesTable.invoiceNumber,
      customerName: customersTable.name,
      issueDate: receivablesTable.issueDate,
      dueDate: receivablesTable.dueDate,
      amount: receivablesTable.amount,
      paidAmount: receivablesTable.paidAmount,
      status: receivablesTable.status,
    })
    .from(receivablesTable)
    .leftJoin(customersTable, eq(receivablesTable.customerId, customersTable.id))
    .orderBy(receivablesTable.id);
  const data = rows.map((r) => ({
    "Số hóa đơn": r.invoiceNumber,
    "Khách hàng": r.customerName ?? "",
    "Ngày HĐ": r.issueDate ? new Date(r.issueDate).toLocaleDateString("vi-VN") : "",
    "Hạn thanh toán": r.dueDate ? new Date(r.dueDate).toLocaleDateString("vi-VN") : "",
    "Tổng tiền": Number(r.amount),
    "Đã thanh toán": Number(r.paidAmount ?? 0),
    "Còn lại": Number(r.amount) - Number(r.paidAmount ?? 0),
    "Trạng thái": r.status,
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Công nợ");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="cong-no.xlsx"');
  res.send(buf);
});

export default router;
