import { Router } from "express";
import { db, returnExchangesTable, scrapMaterialsTable } from "@workspace/db";
import { and, eq, ne, sum, count, desc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

// ─── GET dashboard ────────────────────────────────────────────────────────────
router.get("/dashboard", async (req, res): Promise<void> => {
  const [totalRow, ngRow, shortageRow, replacementRow, scrapRow, openRow, byStatusRows, byReasonRows] =
    await Promise.all([
      db.select({ cnt: count() }).from(returnExchangesTable),
      db.select({ cnt: count() }).from(returnExchangesTable).where(eq(returnExchangesTable.reasonType, "NG")),
      db.select({ cnt: count() }).from(returnExchangesTable).where(eq(returnExchangesTable.reasonType, "Giao thiếu")),
      db.select({ total: sum(returnExchangesTable.replacementQty) }).from(returnExchangesTable),
      db.select({ total: sum(returnExchangesTable.returnQty) }).from(returnExchangesTable).where(eq(returnExchangesTable.reasonType, "NG")),
      db.select({ cnt: count() }).from(returnExchangesTable).where(and(ne(returnExchangesTable.status, "closed"), ne(returnExchangesTable.status, "cancelled"))),
      db.select({ status: returnExchangesTable.status, cnt: count() }).from(returnExchangesTable).groupBy(returnExchangesTable.status),
      db.select({ reasonType: returnExchangesTable.reasonType, cnt: count() }).from(returnExchangesTable).groupBy(returnExchangesTable.reasonType),
    ]);

  res.json({
    total: totalRow[0]?.cnt ?? 0,
    ngReturns: ngRow[0]?.cnt ?? 0,
    shortageReturns: shortageRow[0]?.cnt ?? 0,
    replacementQtyTotal: Number(replacementRow[0]?.total ?? 0),
    scrapQtyTotal: Number(scrapRow[0]?.total ?? 0),
    openReturns: openRow[0]?.cnt ?? 0,
    byStatus: byStatusRows,
    byReason: byReasonRows,
  });
});

// ─── GET list ─────────────────────────────────────────────────────────────────
router.get("/", async (req, res): Promise<void> => {
  const { status, reasonType, customerId } = req.query as Record<string, string>;
  const conditions: ReturnType<typeof eq>[] = [];
  if (status) conditions.push(eq(returnExchangesTable.status, status));
  if (reasonType) conditions.push(eq(returnExchangesTable.reasonType, reasonType));
  if (customerId) conditions.push(eq(returnExchangesTable.customerId, Number(customerId)));

  const rows = await db
    .select()
    .from(returnExchangesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(returnExchangesTable.createdAt));

  res.json(rows);
});

// ─── POST create ──────────────────────────────────────────────────────────────
router.post("/", async (req, res): Promise<void> => {
  const body = req.body;
  const [row] = await db.insert(returnExchangesTable).values({
    returnNo: body.returnNo,
    customerId: body.customerId ?? null,
    customerName: body.customerName ?? null,
    customerPO: body.customerPO ?? null,
    originalDeliveryNo: body.originalDeliveryNo ?? null,
    originalSalesOrderNo: body.originalSalesOrderNo ?? null,
    productId: body.productId ?? null,
    internalProductCode: body.internalProductCode ?? null,
    customerProductCode: body.customerProductCode ?? null,
    productName: body.productName ?? null,
    returnQty: body.returnQty ?? 0,
    replacementQty: body.replacementQty ?? 0,
    reasonType: body.reasonType ?? "NG",
    reasonDescription: body.reasonDescription ?? null,
    returnDate: body.returnDate ?? null,
    status: body.status ?? "draft",
    responsiblePerson: body.responsiblePerson ?? null,
    approvedBy: body.approvedBy ?? null,
    note: body.note ?? null,
    replacementDeliveryNo: body.replacementDeliveryNo ?? null,
    replacementDeliveryDate: body.replacementDeliveryDate ?? null,
    replacementDeliveryStatus: body.replacementDeliveryStatus ?? null,
    hasCustomerSystem: body.hasCustomerSystem ?? false,
    customerSystemDocNo: body.customerSystemDocNo ?? null,
    deliveryNoteTemplateType: body.deliveryNoteTemplateType ?? "tvt",
    deliveryAddress: body.deliveryAddress ?? null,
    preparedBy: body.preparedBy ?? null,
    deliveredBy: body.deliveredBy ?? null,
  }).returning();
  res.status(201).json(row);
});

// ─── PUT update ───────────────────────────────────────────────────────────────
router.put("/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body;

  // Load existing record to compare status transition
  const [existing] = await db.select().from(returnExchangesTable).where(eq(returnExchangesTable.id, id));
  if (!existing) { void res.status(404).json({ message: "Not found" }); return; }

  const newStatus = body.status ?? existing.status;
  let linkedScrapLotNo = existing.linkedScrapLotNo;
  let approvedAt = existing.approvedAt;

  // Auto-approve timestamp
  if (newStatus === "approved" && existing.status !== "approved" && body.approvedBy) {
    approvedAt = new Date();
  }

  // Auto-create scrap record when transitioning to scrap_received with reasonType NG
  if (
    newStatus === "scrap_received" &&
    existing.status !== "scrap_received" &&
    (body.reasonType ?? existing.reasonType) === "NG" &&
    !existing.linkedScrapLotNo
  ) {
    const scrapLotNo = `SCR-RET-${existing.returnNo}`;
    try {
      await db.insert(scrapMaterialsTable).values({
        lotNo: scrapLotNo,
        sourceType: "return_ng",
        productId: existing.productId ?? null,
        materialCode: existing.internalProductCode ?? null,
        color: null,
        weightKg: "0", // weight unknown at this stage
        productionOrderNo: existing.originalSalesOrderNo ?? null,
        reusable: false,
        recycleStatus: "waiting",
        notes: `Hàng NG đổi trả từ khách ${existing.customerName ?? ""}. Phiếu đổi trả: ${existing.returnNo}. SL: ${existing.returnQty} sp`,
      }).onConflictDoNothing();
      linkedScrapLotNo = scrapLotNo;
    } catch (e) {
      req.log.warn({ err: e }, "Failed to auto-create scrap record for return");
    }
  }

  const [row] = await db.update(returnExchangesTable).set({
    returnNo: body.returnNo ?? existing.returnNo,
    customerId: body.customerId ?? null,
    customerName: body.customerName ?? null,
    customerPO: body.customerPO ?? null,
    originalDeliveryNo: body.originalDeliveryNo ?? null,
    originalSalesOrderNo: body.originalSalesOrderNo ?? null,
    productId: body.productId ?? null,
    internalProductCode: body.internalProductCode ?? null,
    customerProductCode: body.customerProductCode ?? null,
    productName: body.productName ?? null,
    returnQty: body.returnQty ?? existing.returnQty,
    replacementQty: body.replacementQty ?? existing.replacementQty,
    reasonType: body.reasonType ?? existing.reasonType,
    reasonDescription: body.reasonDescription ?? null,
    returnDate: body.returnDate ?? null,
    status: newStatus,
    responsiblePerson: body.responsiblePerson ?? null,
    approvedBy: body.approvedBy ?? null,
    approvedAt,
    note: body.note ?? null,
    replacementDeliveryNo: body.replacementDeliveryNo ?? null,
    replacementDeliveryDate: body.replacementDeliveryDate ?? null,
    replacementDeliveryStatus: body.replacementDeliveryStatus ?? null,
    linkedScrapLotNo,
    hasCustomerSystem: body.hasCustomerSystem ?? false,
    customerSystemDocNo: body.customerSystemDocNo ?? null,
    deliveryNoteTemplateType: body.deliveryNoteTemplateType ?? "tvt",
    deliveryAddress: body.deliveryAddress ?? null,
    preparedBy: body.preparedBy ?? null,
    deliveredBy: body.deliveredBy ?? null,
    updatedAt: new Date(),
  }).where(eq(returnExchangesTable.id, id)).returning();

  if (!row) { void res.status(404).json({ message: "Not found" }); return; }
  res.json(row);
});

// ─── DELETE ───────────────────────────────────────────────────────────────────
router.delete("/:id", async (req, res): Promise<void> => {
  await db.delete(returnExchangesTable).where(eq(returnExchangesTable.id, Number(req.params.id)));
  res.status(204).end();
});

export default router;
