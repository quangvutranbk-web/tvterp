import { Router } from "express";
import { db } from "@workspace/db";
import {
  customerOrdersTable,
  deliveriesTable,
  productionOrdersTable,
  productionInstructionsTable,
  qcLineInspectionsTable,
  ngRecordsTable,
  nonConformingProductsTable,
  materialLotsTable,
  mixingInstructionsTable,
} from "@workspace/db";
import { ilike, or } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const q = (req.query.query as string) ?? "";
  const type = (req.query.type as string) ?? "auto";

  if (!q.trim()) {
    res.json({ query: q, queryType: type });
    return;
  }

  const pattern = `%${q}%`;

  const [
    customerOrders,
    deliveries,
    productionOrders,
    productionInstructions,
    qcInspections,
    ngRecords,
    ncpRecords,
    materialLots,
    mixingInstructions,
  ] = await Promise.all([
    db.select().from(customerOrdersTable)
      .where(or(
        ilike(customerOrdersTable.poNumber, pattern),
        ilike(customerOrdersTable.customerOrderNo, pattern),
      ))
      .limit(20),
    db.select().from(deliveriesTable)
      .where(ilike(deliveriesTable.code, pattern))
      .limit(20),
    db.select().from(productionOrdersTable)
      .where(ilike(productionOrdersTable.code, pattern))
      .limit(20),
    db.select().from(productionInstructionsTable)
      .where(or(
        ilike(productionInstructionsTable.instructionNo, pattern),
        ilike(productionInstructionsTable.productionOrderNo, pattern),
        ilike(productionInstructionsTable.customerOrderNo, pattern),
      ))
      .limit(20),
    db.select().from(qcLineInspectionsTable)
      .where(ilike(qcLineInspectionsTable.productionOrderNo, pattern))
      .limit(20),
    db.select().from(ngRecordsTable)
      .where(or(
        ilike(ngRecordsTable.productionOrderNo, pattern),
        ilike(ngRecordsTable.materialLot, pattern),
      ))
      .limit(20),
    db.select().from(nonConformingProductsTable)
      .where(or(
        ilike(nonConformingProductsTable.ncpNo, pattern),
        ilike(nonConformingProductsTable.lotNo, pattern),
        ilike(nonConformingProductsTable.relatedComplaintNo, pattern),
      ))
      .limit(20),
    db.select().from(materialLotsTable)
      .where(ilike(materialLotsTable.lotNo, pattern))
      .limit(20),
    db.select().from(mixingInstructionsTable)
      .where(or(
        ilike(mixingInstructionsTable.mixingInstructionNo, pattern),
        ilike(mixingInstructionsTable.productionInstructionNo, pattern),
      ))
      .limit(20),
  ]);

  res.json({
    query: q,
    queryType: type,
    customerOrders,
    deliveries,
    productionOrders,
    productionInstructions,
    qcInspections,
    ngRecords,
    ncpRecords,
    materialLots,
    mixingInstructions,
  });
});

export default router;
