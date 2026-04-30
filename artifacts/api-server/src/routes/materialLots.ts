import { Router } from "express";
import { db } from "@workspace/db";
import { materialLotsTable } from "@workspace/db/schema";
import { eq, and, asc } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

function generateLotQr(lotNo: string): string {
  return `LOT:${lotNo}`;
}

router.get("/fifo-suggest", async (req, res) => {
  const { materialCode, requiredQty } = req.query as Record<string, string>;
  if (!materialCode || !requiredQty) {
    void res.status(400).json({ message: "materialCode and requiredQty are required" });
  }
  const required = parseFloat(requiredQty);
  // Get available lots for this material ordered by receivedDate (FIFO)
  const lots = await db
    .select()
    .from(materialLotsTable)
    .where(
      and(
        eq(materialLotsTable.materialCode, materialCode),
        eq(materialLotsTable.status, "available")
      )
    )
    .orderBy(asc(materialLotsTable.receivedDate));

  let remaining = required;
  const suggestedLots: Array<{
    id: number;
    lotNo: string;
    receivedDate: string;
    remainingQty: number;
    suggestQty: number;
    locationCode: string | null;
    supplier: string | null;
  }> = [];

  for (const lot of lots) {
    if (remaining <= 0) break;
    const available = parseFloat(String(lot.remainingQty));
    const take = Math.min(available, remaining);
    suggestedLots.push({
      id: lot.id,
      lotNo: lot.lotNo,
      receivedDate: lot.receivedDate.toISOString(),
      remainingQty: available,
      suggestQty: take,
      locationCode: lot.locationCode,
      supplier: lot.supplier,
    });
    remaining -= take;
  }

  const fifoWarning = false; // FIFO is enforced by ordering; warn only if user picks out of order (frontend responsibility)
  const message =
    remaining > 0
      ? `Không đủ tồn kho. Còn thiếu ${remaining} ${lots[0]?.unit ?? "kg"}`
      : null;

  res.json({
    materialCode,
    requiredQty: required,
    lots: suggestedLots,
    fifoWarning,
    message,
  });
});

router.get("/", async (req, res) => {
  const { materialCode, status, locationCode } = req.query as Record<string, string>;
  const conditions = [];
  if (materialCode) conditions.push(eq(materialLotsTable.materialCode, materialCode));
  if (status) conditions.push(eq(materialLotsTable.status, status));
  if (locationCode) conditions.push(eq(materialLotsTable.locationCode, locationCode));
  const rows = await db
    .select()
    .from(materialLotsTable)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(materialLotsTable.receivedDate));
  res.json(rows);
});

router.get("/:id", async (req, res) => {
  const row = await db
    .select()
    .from(materialLotsTable)
    .where(eq(materialLotsTable.id, Number(req.params.id)))
    .then((r) => r[0]);
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.post("/", async (req, res) => {
  const body = req.body;
  const qrCode = generateLotQr(body.lotNo);
  const receivedDate = body.receivedDate ? new Date(body.receivedDate) : new Date();
  const expiryDate = body.expiryDate ? new Date(body.expiryDate) : null;
  const [row] = await db
    .insert(materialLotsTable)
    .values({
      ...body,
      qrCode,
      receivedDate,
      expiryDate,
      quantity: String(body.quantity),
      remainingQty: String(body.remainingQty ?? body.quantity),
    })
    .returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const body = req.body;
  const receivedDate = body.receivedDate ? new Date(body.receivedDate) : undefined;
  const expiryDate = body.expiryDate ? new Date(body.expiryDate) : null;
  const [row] = await db
    .update(materialLotsTable)
    .set({
      ...body,
      receivedDate,
      expiryDate,
      quantity: body.quantity !== undefined ? String(body.quantity) : undefined,
      remainingQty: body.remainingQty !== undefined ? String(body.remainingQty) : undefined,
    })
    .where(eq(materialLotsTable.id, Number(req.params.id)))
    .returning();
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  await db.delete(materialLotsTable).where(eq(materialLotsTable.id, Number(req.params.id)));
  res.status(204).send();
});

export default router;
