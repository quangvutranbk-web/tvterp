import { Router } from "express";
import { db } from "@workspace/db";
import { warehouseLocationsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (_req, res) => {
  const rows = await db
    .select()
    .from(warehouseLocationsTable)
    .orderBy(warehouseLocationsTable.locationCode);
  res.json(rows);
});

router.post("/", async (req, res) => {
  const [row] = await db.insert(warehouseLocationsTable).values(req.body).returning();
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const [row] = await db
    .update(warehouseLocationsTable)
    .set(req.body)
    .where(eq(warehouseLocationsTable.id, Number(req.params.id)))
    .returning();
  if (!row) void res.status(404).json({ message: "Not found" });
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  await db.delete(warehouseLocationsTable).where(eq(warehouseLocationsTable.id, Number(req.params.id)));
  res.status(204).send();
});

export default router;
