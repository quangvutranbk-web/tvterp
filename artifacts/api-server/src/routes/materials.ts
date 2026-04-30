import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, materialsTable } from "@workspace/db";
import {
  CreateMaterialBody,
  UpdateMaterialParams,
  UpdateMaterialBody,
  DeleteMaterialParams,
  ListMaterialsResponse,
  ListMaterialsResponseItem,
  ImportMaterialsBody,
} from "@workspace/api-zod";
import * as XLSX from "xlsx";

const router: IRouter = Router();

function serialize(row: typeof materialsTable.$inferSelect) {
  return {
    ...row,
    stockQty: Number(row.stockQty),
    unitPrice: Number(row.unitPrice),
    reorderLevel: Number(row.reorderLevel),
    customerCode: row.customerCode ?? null,
  };
}

router.get("/materials", async (_req, res): Promise<void> => {
  const rows = await db.select().from(materialsTable).orderBy(materialsTable.id);
  res.json(ListMaterialsResponse.parse(rows.map(serialize)));
});

router.post("/materials", async (req, res): Promise<void> => {
  const parsed = CreateMaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(materialsTable)
    .values({
      ...parsed.data,
      stockQty: String(parsed.data.stockQty),
      unitPrice: String(parsed.data.unitPrice),
      reorderLevel: String(parsed.data.reorderLevel),
      customerCode: parsed.data.customerCode ?? null,
    })
    .returning();
  res.status(201).json(ListMaterialsResponseItem.parse(serialize(row)));
});

router.get("/materials/export", async (_req, res): Promise<void> => {
  const rows = await db.select().from(materialsTable).orderBy(materialsTable.id);
  const data = rows.map((r) => ({
    "Mã NL (NB)": r.code,
    "Mã NL (KH)": r.customerCode ?? "",
    "Tên nguyên liệu": r.name,
    "Đơn vị": r.unit,
    "Tồn kho": Number(r.stockQty),
    "Đơn giá": Number(r.unitPrice),
    "Mức tái đặt": Number(r.reorderLevel),
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Nguyên liệu");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="nguyen-lieu.xlsx"');
  res.send(buf);
});

router.post("/materials/import", async (req, res): Promise<void> => {
  const parsed = ImportMaterialsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const errors: { row: number; reason: string }[] = [];
  let successCount = 0;
  for (let i = 0; i < parsed.data.rows.length; i++) {
    const r = parsed.data.rows[i];
    if (!r.code || !r.name || !r.unit) {
      errors.push({ row: i + 2, reason: "Thiếu mã, tên hoặc đơn vị" });
      continue;
    }
    try {
      await db
        .insert(materialsTable)
        .values({
          code: r.code,
          name: r.name,
          unit: r.unit,
          stockQty: String(r.stockQty ?? 0),
          unitPrice: String(r.unitPrice ?? 0),
          reorderLevel: String(r.reorderLevel ?? 0),
          customerCode: r.customerCode ?? null,
        })
        .onConflictDoUpdate({
          target: materialsTable.code,
          set: {
            name: r.name,
            unit: r.unit,
            unitPrice: String(r.unitPrice ?? 0),
            reorderLevel: String(r.reorderLevel ?? 0),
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

router.patch("/materials/:id", async (req, res): Promise<void> => {
  const params = UpdateMaterialParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMaterialBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(materialsTable)
    .set({
      ...body.data,
      stockQty: String(body.data.stockQty),
      unitPrice: String(body.data.unitPrice),
      reorderLevel: String(body.data.reorderLevel),
      customerCode: body.data.customerCode ?? null,
    })
    .where(eq(materialsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy nguyên liệu" });
    return;
  }
  res.json(ListMaterialsResponseItem.parse(serialize(row)));
});

router.delete("/materials/:id", async (req, res): Promise<void> => {
  const params = DeleteMaterialParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(materialsTable).where(eq(materialsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
