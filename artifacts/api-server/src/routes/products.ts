import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, productsTable } from "@workspace/db";
import {
  CreateProductBody,
  GetProductParams,
  UpdateProductParams,
  UpdateProductBody,
  DeleteProductParams,
  SetProductBomParams,
  SetProductBomBody,
  ListProductsResponse,
  ListProductsResponseItem,
  GetProductResponse,
  ImportProductsBody,
} from "@workspace/api-zod";
import * as XLSX from "xlsx";

const router: IRouter = Router();

function listSerialize(row: typeof productsTable.$inferSelect) {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    unit: row.unit,
    cycleTimeSec: row.cycleTimeSec,
    cavities: row.cavities,
    unitPrice: Number(row.unitPrice),
    moldId: row.moldId,
    customerCode: row.customerCode ?? null,
    materialType: row.materialType ?? "self_material",
    createdAt: row.createdAt,
  };
}

function detailSerialize(row: typeof productsTable.$inferSelect) {
  return {
    ...listSerialize(row),
    bom: row.bom ?? [],
  };
}

router.get("/products", async (_req, res): Promise<void> => {
  const rows = await db.select().from(productsTable).orderBy(productsTable.id);
  res.json(ListProductsResponse.parse(rows.map(listSerialize)));
});

router.post("/products", async (req, res): Promise<void> => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(productsTable)
    .values({
      sku: parsed.data.sku,
      name: parsed.data.name,
      unit: parsed.data.unit,
      cycleTimeSec: parsed.data.cycleTimeSec,
      cavities: parsed.data.cavities,
      unitPrice: String(parsed.data.unitPrice),
      moldId: parsed.data.moldId ?? null,
      customerCode: parsed.data.customerCode ?? null,
      materialType: (parsed.data as { materialType?: string | null }).materialType ?? "self_material",
    })
    .returning();
  res.status(201).json(ListProductsResponseItem.parse(listSerialize(row)));
});

router.get("/products/export", async (_req, res): Promise<void> => {
  const rows = await db.select().from(productsTable).orderBy(productsTable.id);
  const data = rows.map((r) => ({
    "Mã NB (SKU)": r.sku,
    "Mã KH": r.customerCode ?? "",
    "Tên sản phẩm": r.name,
    "Đơn vị": r.unit,
    "Chu kỳ (s)": r.cycleTimeSec,
    "Số cavity": r.cavities,
    "Đơn giá": Number(r.unitPrice),
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sản phẩm");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="san-pham.xlsx"');
  res.send(buf);
});

router.post("/products/import", async (req, res): Promise<void> => {
  const parsed = ImportProductsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const errors: { row: number; reason: string }[] = [];
  let successCount = 0;
  for (let i = 0; i < parsed.data.rows.length; i++) {
    const r = parsed.data.rows[i];
    if (!r.sku || !r.name || !r.unit) {
      errors.push({ row: i + 2, reason: "Thiếu mã SKU, tên hoặc đơn vị" });
      continue;
    }
    try {
      await db
        .insert(productsTable)
        .values({
          sku: r.sku,
          name: r.name,
          unit: r.unit,
          cycleTimeSec: 0,
          cavities: 1,
          unitPrice: String(r.unitPrice ?? 0),
          customerCode: r.customerCode ?? null,
        })
        .onConflictDoUpdate({
          target: productsTable.sku,
          set: {
            name: r.name,
            unit: r.unit,
            unitPrice: String(r.unitPrice ?? 0),
            customerCode: r.customerCode ?? null,
          },
        });
      successCount++;
    } catch (e: unknown) {
      errors.push({ row: i + 2, reason: e instanceof Error ? e.message : String(e) });
    }
  }
  res.json({ successCount, errorCount: errors.length, errors });
});

router.get("/products/:id", async (req, res): Promise<void> => {
  const params = GetProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db.select().from(productsTable).where(eq(productsTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    return;
  }
  res.json(GetProductResponse.parse(detailSerialize(row)));
});

router.patch("/products/:id", async (req, res): Promise<void> => {
  const params = UpdateProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProductBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(productsTable)
    .set({
      sku: body.data.sku,
      name: body.data.name,
      unit: body.data.unit,
      cycleTimeSec: body.data.cycleTimeSec,
      cavities: body.data.cavities,
      unitPrice: String(body.data.unitPrice),
      moldId: body.data.moldId ?? null,
      customerCode: body.data.customerCode ?? null,
      materialType: (body.data as { materialType?: string | null }).materialType ?? undefined,
    })
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    return;
  }
  res.json(ListProductsResponseItem.parse(listSerialize(row)));
});

router.delete("/products/:id", async (req, res): Promise<void> => {
  const params = DeleteProductParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(productsTable).where(eq(productsTable.id, params.data.id));
  res.sendStatus(204);
});

router.put("/products/:id/bom", async (req, res): Promise<void> => {
  const params = SetProductBomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SetProductBomBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(productsTable)
    .set({ bom: body.data.items })
    .where(eq(productsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy sản phẩm" });
    return;
  }
  res.json(GetProductResponse.parse(detailSerialize(row)));
});

export default router;
