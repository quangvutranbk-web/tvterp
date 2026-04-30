import { Router, type IRouter } from "express";
import { inArray } from "drizzle-orm";
import { db, customerOrdersTable, productsTable, materialsTable } from "@workspace/db";
import { GetMrpResponse } from "@workspace/api-zod";
import type { BomItem } from "@workspace/db";

const router: IRouter = Router();

router.get("/mrp", async (_req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(customerOrdersTable)
    .where(inArray(customerOrdersTable.status, ["new", "confirmed", "in_production"]))
    .orderBy(customerOrdersTable.dueDate);

  const products = await db.select().from(productsTable);
  const materials = await db.select().from(materialsTable);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const materialMap = new Map(materials.map((m) => [m.id, m]));

  const rows: {
    orderId: number;
    poNumber: string;
    orderType: string;
    priority: string;
    dueDate: Date;
    productId: number;
    productSku: string;
    productName: string;
    orderQty: number;
    materialId: number;
    materialCode: string;
    materialName: string;
    materialType: string;
    requiredQty: number;
    availableQty: number;
    shortage: number;
    status: string;
  }[] = [];

  for (const order of orders) {
    const items = (order.items ?? []) as { productId: number; quantity: number; unitPrice: number }[];
    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) continue;
      const bom = (product.bom ?? []) as BomItem[];
      for (const bomItem of bom) {
        const material = materialMap.get(bomItem.materialId);
        if (!material) continue;
        const scrapRate = bomItem.scrapRate ?? 0;
        const requiredQty = item.quantity * bomItem.quantity * (1 + scrapRate / 100);
        const availableQty = Number(material.stockQty);
        const shortage = Math.max(0, requiredQty - availableQty);
        rows.push({
          orderId: order.id,
          poNumber: order.poNumber,
          orderType: order.orderType ?? "confirmed",
          priority: order.priority ?? "normal",
          dueDate: order.dueDate,
          productId: product.id,
          productSku: product.sku,
          productName: product.name,
          orderQty: item.quantity,
          materialId: material.id,
          materialCode: material.code,
          materialName: material.name,
          materialType: product.materialType ?? "self_material",
          requiredQty: Math.round(requiredQty * 1000) / 1000,
          availableQty,
          shortage: Math.round(shortage * 1000) / 1000,
          status: shortage > 0 ? "shortage" : "ok",
        });
      }
    }
  }

  res.json(GetMrpResponse.parse(rows));
});

export default router;
