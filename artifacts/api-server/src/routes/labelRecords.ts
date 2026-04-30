import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, labelRecordsTable } from "@workspace/db";
import {
  CreateLabelRecordBody,
  CreateLabelRecordBatchBody,
  GetLabelRecordParams,
  ListLabelRecordsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/label-records", async (req, res): Promise<void> => {
  const query = ListLabelRecordsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  let rows;
  if (query.data.qrCode) {
    rows = await db
      .select()
      .from(labelRecordsTable)
      .where(eq(labelRecordsTable.qrCode, query.data.qrCode))
      .orderBy(labelRecordsTable.id);
  } else if (query.data.productCode) {
    rows = await db
      .select()
      .from(labelRecordsTable)
      .where(eq(labelRecordsTable.productCode, query.data.productCode))
      .orderBy(labelRecordsTable.id);
  } else {
    rows = await db
      .select()
      .from(labelRecordsTable)
      .orderBy(labelRecordsTable.id);
  }
  res.json(rows);
});

router.post("/label-records/batch", async (req, res): Promise<void> => {
  const parsed = CreateLabelRecordBatchBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if (parsed.data.records.length === 0) {
    res.status(201).json([]);
    return;
  }
  const rows = await db
    .insert(labelRecordsTable)
    .values(
      parsed.data.records.map((r) => ({
        productCode: r.productCode,
        productName: r.productName,
        quantity: r.quantity,
        boxNumber: r.boxNumber,
        totalBoxes: r.totalBoxes,
        productionOrder: r.productionOrder ?? null,
        lotNumber: r.lotNumber ?? null,
        customerName: r.customerName ?? null,
        qrCode: r.qrCode,
      }))
    )
    .returning();
  res.status(201).json(rows);
});

router.post("/label-records", async (req, res): Promise<void> => {
  const parsed = CreateLabelRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(labelRecordsTable)
    .values({
      productCode: parsed.data.productCode,
      productName: parsed.data.productName,
      quantity: parsed.data.quantity,
      boxNumber: parsed.data.boxNumber,
      totalBoxes: parsed.data.totalBoxes,
      productionOrder: parsed.data.productionOrder ?? null,
      lotNumber: parsed.data.lotNumber ?? null,
      customerName: parsed.data.customerName ?? null,
      qrCode: parsed.data.qrCode,
    })
    .returning();
  res.status(201).json(row);
});

router.get("/label-records/:qrCode", async (req, res): Promise<void> => {
  const params = GetLabelRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(labelRecordsTable)
    .where(eq(labelRecordsTable.qrCode, params.data.qrCode));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy tem nhãn" });
    return;
  }
  res.json(row);
});

export default router;
