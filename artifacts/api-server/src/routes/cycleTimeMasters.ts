import { Router, type IRouter } from "express";
import { eq, and, isNull, type SQL } from "drizzle-orm";
import { db, cycleTimeMastersTable } from "@workspace/db";
import {
  CreateCycleTimeMasterBody,
  UpdateCycleTimeMasterParams,
  UpdateCycleTimeMasterBody,
  DeleteCycleTimeMasterParams,
  ListCycleTimeMastersQueryParams,
  ApproveCycleTimeMasterParams,
  ApproveCycleTimeMasterBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

function mapCT(row: any) {
  return {
    id: row.id,
    productId: row.productId ?? null,
    internalProductCode: row.internalProductCode ?? null,
    customerProductCode: row.customerProductCode ?? null,
    productName: row.productName,
    moldId: row.moldId ?? null,
    machineTon: row.machineTon,
    cavity: row.cavity,
    cycleTimeSeconds: Number(row.cycleTimeSeconds),
    effectiveDate: row.effectiveDate,
    version: row.version,
    status: row.status,
    reasonForChange: row.reasonForChange ?? null,
    approvedBy: row.approvedBy ?? null,
    approvedAt: row.approvedAt ?? null,
    createdAt: row.createdAt,
  };
}

router.get("/cycle-time-masters", async (req, res): Promise<void> => {
  const q = ListCycleTimeMastersQueryParams.safeParse(req.query);
  if (!q.success) {
    res.status(400).json({ error: q.error.message });
    return;
  }
  const conds: SQL[] = [];
  if (q.data.productId) conds.push(eq(cycleTimeMastersTable.productId, q.data.productId));
  if (q.data.status) conds.push(eq(cycleTimeMastersTable.status, q.data.status));
  if (q.data.machineTon) conds.push(eq(cycleTimeMastersTable.machineTon, q.data.machineTon));

  const rows = await db
    .select()
    .from(cycleTimeMastersTable)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(cycleTimeMastersTable.productName, cycleTimeMastersTable.version);

  res.json(rows.map(mapCT));
});

router.post("/cycle-time-masters", async (req, res): Promise<void> => {
  const parsed = CreateCycleTimeMasterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(cycleTimeMastersTable)
    .values({
      productId: parsed.data.productId ?? null,
      internalProductCode: parsed.data.internalProductCode ?? null,
      customerProductCode: parsed.data.customerProductCode ?? null,
      productName: parsed.data.productName,
      moldId: parsed.data.moldId ?? null,
      machineTon: parsed.data.machineTon,
      cavity: parsed.data.cavity,
      cycleTimeSeconds: String(parsed.data.cycleTimeSeconds),
      effectiveDate: new Date(parsed.data.effectiveDate),
      version: parsed.data.version,
      status: parsed.data.status,
      reasonForChange: parsed.data.reasonForChange ?? null,
    })
    .returning();
  res.status(201).json(mapCT(row));
});

router.patch("/cycle-time-masters/:id", async (req, res): Promise<void> => {
  const p = UpdateCycleTimeMasterParams.safeParse(req.params);
  const body = UpdateCycleTimeMasterBody.safeParse(req.body);
  if (!p.success || !body.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [row] = await db
    .update(cycleTimeMastersTable)
    .set({
      productId: body.data.productId ?? null,
      internalProductCode: body.data.internalProductCode ?? null,
      customerProductCode: body.data.customerProductCode ?? null,
      productName: body.data.productName,
      moldId: body.data.moldId ?? null,
      machineTon: body.data.machineTon,
      cavity: body.data.cavity,
      cycleTimeSeconds: String(body.data.cycleTimeSeconds),
      effectiveDate: new Date(body.data.effectiveDate),
      version: body.data.version,
      status: body.data.status,
      reasonForChange: body.data.reasonForChange ?? null,
    })
    .where(eq(cycleTimeMastersTable.id, p.data.id))
    .returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(mapCT(row));
});

router.post("/cycle-time-masters/:id/approve", async (req, res): Promise<void> => {
  const p = ApproveCycleTimeMasterParams.safeParse(req.params);
  const body = ApproveCycleTimeMasterBody.safeParse(req.body);
  if (!p.success || !body.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  // Fetch the CT being approved
  const [target] = await db
    .select()
    .from(cycleTimeMastersTable)
    .where(eq(cycleTimeMastersTable.id, p.data.id));

  if (!target) { res.status(404).json({ error: "Not found" }); return; }
  if (target.status !== "draft") {
    res.status(400).json({ error: "Only draft CT can be approved" });
    return;
  }

  // Mark all existing Effective CTs for same product+moldId+machineTon as Obsolete
  // NOTE: SQL `col = NULL` is never true; must use isNull() for null mold/product checks
  const moldCondition: SQL = target.moldId
    ? eq(cycleTimeMastersTable.moldId, target.moldId)
    : isNull(cycleTimeMastersTable.moldId);
  const productCondition: SQL = target.productId
    ? eq(cycleTimeMastersTable.productId, target.productId)
    : eq(cycleTimeMastersTable.internalProductCode, target.internalProductCode ?? "");

  await db
    .update(cycleTimeMastersTable)
    .set({ status: "obsolete" })
    .where(
      and(
        eq(cycleTimeMastersTable.status, "effective"),
        eq(cycleTimeMastersTable.machineTon, target.machineTon),
        moldCondition,
        productCondition,
      ),
    );

  // Approve the target
  const [updated] = await db
    .update(cycleTimeMastersTable)
    .set({
      status: "effective",
      approvedBy: body.data.approvedBy,
      approvedAt: new Date(),
    })
    .where(eq(cycleTimeMastersTable.id, p.data.id))
    .returning();

  res.json(mapCT(updated));
});

router.delete("/cycle-time-masters/:id", async (req, res): Promise<void> => {
  const p = DeleteCycleTimeMasterParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(cycleTimeMastersTable).where(eq(cycleTimeMastersTable.id, p.data.id));
  res.sendStatus(204);
});

export default router;
