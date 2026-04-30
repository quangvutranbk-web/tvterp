import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, materialsTable, productsTable } from "@workspace/db";
import {
  AdjustInventoryBody,
  AdjustInventoryResponse,
  ListRawInventoryResponse,
  ListFinishedInventoryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory/raw", async (_req, res): Promise<void> => {
  const rows = await db.select().from(materialsTable).orderBy(materialsTable.id);
  res.json(
    ListRawInventoryResponse.parse(
      rows.map((r) => {
        const stockQty = Number(r.stockQty);
        const unitPrice = Number(r.unitPrice);
        const reorderLevel = Number(r.reorderLevel);
        return {
          materialId: r.id,
          materialCode: r.code,
          materialName: r.name,
          unit: r.unit,
          stockQty,
          reorderLevel,
          unitPrice,
          valueTotal: stockQty * unitPrice,
        };
      }),
    ),
  );
});

router.get("/inventory/finished", async (_req, res): Promise<void> => {
  const rows = await db.select().from(productsTable).orderBy(productsTable.id);
  res.json(
    ListFinishedInventoryResponse.parse(
      rows.map((r) => {
        const stockQty = r.stockQty;
        const unitPrice = Number(r.unitPrice);
        return {
          productId: r.id,
          productSku: r.sku,
          productName: r.name,
          unit: r.unit,
          stockQty,
          unitPrice,
          valueTotal: stockQty * unitPrice,
        };
      }),
    ),
  );
});

router.post("/inventory/adjust", async (req, res): Promise<void> => {
  const parsed = AdjustInventoryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { kind, targetId, deltaQty } = parsed.data;
  if (kind === "raw") {
    const [row] = await db.select().from(materialsTable).where(eq(materialsTable.id, targetId));
    if (!row) {
      res.status(404).json({ error: "Không tìm thấy nguyên liệu" });
      return;
    }
    const newQty = Number(row.stockQty) + deltaQty;
    await db
      .update(materialsTable)
      .set({ stockQty: String(newQty) })
      .where(eq(materialsTable.id, targetId));
    res.json(AdjustInventoryResponse.parse({ ok: true }));
    return;
  }
  const [row] = await db.select().from(productsTable).where(eq(productsTable.id, targetId));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    return;
  }
  const newQty = row.stockQty + deltaQty;
  await db.update(productsTable).set({ stockQty: newQty }).where(eq(productsTable.id, targetId));
  res.json(AdjustInventoryResponse.parse({ ok: true }));
});

export default router;
