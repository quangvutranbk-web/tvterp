import { Router } from "express";
import { db, customerComplaintsTable } from "@workspace/db";
import { and, eq, gte, lte, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const { status, severity, customerId, from, to } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (status) conditions.push(eq(customerComplaintsTable.status, status));
  if (severity) conditions.push(eq(customerComplaintsTable.severity, severity));
  if (customerId) conditions.push(eq(customerComplaintsTable.customerId, Number(customerId)));
  if (from) conditions.push(gte(customerComplaintsTable.complaintDate, from));
  if (to) conditions.push(lte(customerComplaintsTable.complaintDate, to));

  const rows = await db
    .select()
    .from(customerComplaintsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(customerComplaintsTable.createdAt));

  res.json(rows);
});

router.get("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const [row] = await db.select().from(customerComplaintsTable).where(eq(customerComplaintsTable.id, id));
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(customerComplaintsTable).values({
    complaintNo: body.complaintNo,
    customerId: body.customerId ?? null,
    customerName: body.customerName ?? null,
    customerPO: body.customerPO ?? null,
    productId: body.productId ?? null,
    internalProductCode: body.internalProductCode ?? null,
    customerProductCode: body.customerProductCode ?? null,
    productName: body.productName ?? null,
    deliveryNo: body.deliveryNo ?? null,
    lotNo: body.lotNo ?? null,
    complaintDate: body.complaintDate ?? null,
    complaintType: body.complaintType ?? null,
    complaintDescription: body.complaintDescription ?? null,
    complaintQty: body.complaintQty ?? null,
    severity: body.severity ?? "medium",
    status: body.status ?? "new",
    responsibleDepartment: body.responsibleDepartment ?? null,
    owner: body.owner ?? null,
    dueDate: body.dueDate ?? null,
    d1Team: body.d1Team ?? null,
    d2Problem: body.d2Problem ?? null,
    d3Containment: body.d3Containment ?? null,
    d4RootCause: body.d4RootCause ?? null,
    d5CorrectiveAction: body.d5CorrectiveAction ?? null,
    d6Implement: body.d6Implement ?? null,
    d7Prevent: body.d7Prevent ?? null,
    d8Closure: body.d8Closure ?? null,
    customerResponse: body.customerResponse ?? null,
  }).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;
  const closedAt = body.status === "closed" ? new Date() : (body.closedAt ? new Date(body.closedAt) : null);
  const [row] = await db.update(customerComplaintsTable).set({
    complaintNo: body.complaintNo,
    customerId: body.customerId ?? null,
    customerName: body.customerName ?? null,
    customerPO: body.customerPO ?? null,
    productId: body.productId ?? null,
    internalProductCode: body.internalProductCode ?? null,
    customerProductCode: body.customerProductCode ?? null,
    productName: body.productName ?? null,
    deliveryNo: body.deliveryNo ?? null,
    lotNo: body.lotNo ?? null,
    complaintDate: body.complaintDate ?? null,
    complaintType: body.complaintType ?? null,
    complaintDescription: body.complaintDescription ?? null,
    complaintQty: body.complaintQty ?? null,
    severity: body.severity ?? "medium",
    status: body.status ?? "new",
    responsibleDepartment: body.responsibleDepartment ?? null,
    owner: body.owner ?? null,
    dueDate: body.dueDate ?? null,
    d1Team: body.d1Team ?? null,
    d2Problem: body.d2Problem ?? null,
    d3Containment: body.d3Containment ?? null,
    d4RootCause: body.d4RootCause ?? null,
    d5CorrectiveAction: body.d5CorrectiveAction ?? null,
    d6Implement: body.d6Implement ?? null,
    d7Prevent: body.d7Prevent ?? null,
    d8Closure: body.d8Closure ?? null,
    customerResponse: body.customerResponse ?? null,
    closedAt,
    updatedAt: new Date(),
  }).where(eq(customerComplaintsTable.id, id)).returning();
  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(customerComplaintsTable).where(eq(customerComplaintsTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
