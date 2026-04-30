import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  db,
  machinesTable,
  machineRuntimeTable,
  productionOrdersTable,
  productsTable,
} from "@workspace/db";
import {
  CreateMachineBody,
  UpdateMachineParams,
  UpdateMachineBody,
  DeleteMachineParams,
  ListMachinesResponse,
  ListMachinesResponseItem,
  GetMachinesRealtimeResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/machines", async (_req, res): Promise<void> => {
  const rows = await db.select().from(machinesTable).orderBy(machinesTable.id);
  res.json(ListMachinesResponse.parse(rows));
});

function toMachineRow(data: { code?: string; name?: string; tonnage?: number; status?: string; location?: string | null; purchasePrice?: number; purchaseDate?: Date | string | null; usefulLifeYears?: number; depreciationMethod?: string; costPerHour?: number }) {
  return {
    ...data,
    purchasePrice: data.purchasePrice !== undefined ? String(data.purchasePrice) : undefined,
    costPerHour: data.costPerHour !== undefined ? String(data.costPerHour) : undefined,
  };
}

router.post("/machines", async (req, res): Promise<void> => {
  const parsed = CreateMachineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db.insert(machinesTable).values(toMachineRow(parsed.data) as any).returning();
  await db
    .insert(machineRuntimeTable)
    .values({ machineId: row.id, status: row.status })
    .onConflictDoNothing();
  res.status(201).json(ListMachinesResponseItem.parse(row));
});

router.patch("/machines/:id", async (req, res): Promise<void> => {
  const params = UpdateMachineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMachineBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(machinesTable)
    .set(toMachineRow(body.data) as any)
    .where(eq(machinesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy máy" });
    return;
  }
  res.json(ListMachinesResponseItem.parse(row));
});

router.delete("/machines/:id", async (req, res): Promise<void> => {
  const params = DeleteMachineParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(machineRuntimeTable).where(eq(machineRuntimeTable.machineId, params.data.id));
  await db.delete(machinesTable).where(eq(machinesTable.id, params.data.id));
  res.sendStatus(204);
});

router.get("/machines/realtime", async (_req, res): Promise<void> => {
  const machines = await db.select().from(machinesTable).orderBy(machinesTable.id);
  const runtimes = await db.select().from(machineRuntimeTable);
  const runtimeById = new Map(runtimes.map((r) => [r.machineId, r]));

  const orders = await db.select().from(productionOrdersTable);
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const products = await db.select().from(productsTable);
  const productById = new Map(products.map((p) => [p.id, p]));

  const now = new Date();
  const resolved = await Promise.all(
    machines.map(async (m) => {
      const rt = runtimeById.get(m.id);
      const status = m.status;
      const order = rt?.currentProductionOrderId
        ? orderById.get(rt.currentProductionOrderId)
        : undefined;
      const product = order ? productById.get(order.productId) : undefined;

      let okQty = rt?.okQty ?? 0;
      let ngQty = rt?.ngQty ?? 0;
      let lastUpdate = rt?.lastUpdate ?? now;

      if (status === "running" && order && product) {
        const lastTs = rt?.lastUpdate ? new Date(rt.lastUpdate).getTime() : now.getTime();
        const elapsedSec = Math.max(0, Math.floor((now.getTime() - lastTs) / 1000));
        const cycle = product.cycleTimeSec || 30;
        const partsPerCycle = product.cavities || 1;
        const newCycles = Math.floor(elapsedSec / cycle);
        if (newCycles > 0) {
          const produced = newCycles * partsPerCycle;
          const ng = Math.max(0, Math.floor(produced * 0.04));
          const ok = produced - ng;
          okQty += ok;
          ngQty += ng;
          lastUpdate = now;
          await db
            .update(machineRuntimeTable)
            .set({ okQty, ngQty, lastUpdate: now })
            .where(eq(machineRuntimeTable.machineId, m.id));
        }
      }

      const totalQty = okQty + ngQty;
      const oee = totalQty === 0 ? 0 : Math.round((okQty / totalQty) * 100);

      return {
        id: m.id,
        code: m.code,
        name: m.name,
        tonnage: m.tonnage,
        status,
        currentProductionOrderId: order?.id ?? null,
        currentProductSku: product?.sku ?? null,
        currentProductName: product?.name ?? null,
        targetQty: order?.targetQty ?? null,
        okQty,
        ngQty,
        cycleTimeSec: product?.cycleTimeSec ?? 30,
        oeePercent: oee,
        lastUpdate,
      };
    }),
  );
  res.json(GetMachinesRealtimeResponse.parse(resolved));
});

export default router;
