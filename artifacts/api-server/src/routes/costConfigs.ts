import { Router, type IRouter } from "express";
import { db, costConfigsTable } from "@workspace/db";
import { GetCostConfigResponse, UpsertCostConfigBody, UpsertCostConfigResponse } from "@workspace/api-zod";

const router: IRouter = Router();

function coerceConfig(row: any) {
  return {
    ...row,
    laborCostPerHour: parseFloat(row.laborCostPerHour),
    overheadPercent: parseFloat(row.overheadPercent),
  };
}

router.get("/cost-config", async (_req, res): Promise<void> => {
  const rows = await db.select().from(costConfigsTable).limit(1);
  if (rows.length === 0) {
    const [row] = await db
      .insert(costConfigsTable)
      .values({ laborCostPerHour: "50000", overheadPercent: "10", workingHoursPerMonth: 200 })
      .returning();
    res.json(GetCostConfigResponse.parse(coerceConfig(row)));
    return;
  }
  res.json(GetCostConfigResponse.parse(coerceConfig(rows[0])));
});

router.put("/cost-config", async (req, res): Promise<void> => {
  const parsed = UpsertCostConfigBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const existing = await db.select().from(costConfigsTable).limit(1);
  let row;
  if (existing.length === 0) {
    [row] = await db
      .insert(costConfigsTable)
      .values({
        laborCostPerHour: String(parsed.data.laborCostPerHour),
        overheadPercent: String(parsed.data.overheadPercent),
        workingHoursPerMonth: parsed.data.workingHoursPerMonth,
      })
      .returning();
  } else {
    [row] = await db
      .update(costConfigsTable)
      .set({
        laborCostPerHour: String(parsed.data.laborCostPerHour),
        overheadPercent: String(parsed.data.overheadPercent),
        workingHoursPerMonth: parsed.data.workingHoursPerMonth,
        updatedAt: new Date(),
      })
      .returning();
  }
  res.json(UpsertCostConfigResponse.parse(coerceConfig(row)));
});

export default router;
