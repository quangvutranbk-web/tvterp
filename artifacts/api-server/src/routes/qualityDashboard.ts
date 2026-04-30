import { Router } from "express";
import { db } from "@workspace/db";
import {
  customerComplaintsTable,
  nonConformingProductsTable,
  capaActionsTable,
  ngRecordsTable,
} from "@workspace/db";
import { eq, lt, and, count, sum, ne } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const now = new Date();

  const [
    openComplaintsRows,
    overdueComplaintsRows,
    openNcpRows,
    blockedLotsRows,
    capaOverdueRows,
    totalNgRows,
    complaintByCustomerRows,
    complaintByProductRows,
    complaintBySeverityRows,
    ncpByStatusRows,
    capaByStatusRows,
  ] = await Promise.all([
    db.select({ cnt: count() }).from(customerComplaintsTable)
      .where(ne(customerComplaintsTable.status, "closed")),
    db.select({ cnt: count() }).from(customerComplaintsTable)
      .where(and(
        ne(customerComplaintsTable.status, "closed"),
        lt(customerComplaintsTable.dueDate, now.toISOString().slice(0, 10)),
      )),
    db.select({ cnt: count() }).from(nonConformingProductsTable)
      .where(ne(nonConformingProductsTable.status, "closed")),
    db.select({ cnt: count() }).from(nonConformingProductsTable)
      .where(eq(nonConformingProductsTable.deliveryBlocked, true)),
    db.select({ cnt: count() }).from(capaActionsTable)
      .where(and(
        ne(capaActionsTable.status, "closed"),
        lt(capaActionsTable.dueDate, now.toISOString().slice(0, 10)),
      )),
    db.select({ total: sum(ngRecordsTable.ngQty) }).from(ngRecordsTable),
    db.select({
      customerName: customerComplaintsTable.customerName,
      cnt: count(),
    }).from(customerComplaintsTable)
      .groupBy(customerComplaintsTable.customerName)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db.select({
      productName: customerComplaintsTable.productName,
      cnt: count(),
    }).from(customerComplaintsTable)
      .groupBy(customerComplaintsTable.productName)
      .orderBy(sql`count(*) desc`)
      .limit(10),
    db.select({
      severity: customerComplaintsTable.severity,
      cnt: count(),
    }).from(customerComplaintsTable)
      .groupBy(customerComplaintsTable.severity),
    db.select({
      status: nonConformingProductsTable.status,
      cnt: count(),
    }).from(nonConformingProductsTable)
      .groupBy(nonConformingProductsTable.status),
    db.select({
      status: capaActionsTable.status,
      cnt: count(),
    }).from(capaActionsTable)
      .groupBy(capaActionsTable.status),
  ]);

  res.json({
    openComplaints: openComplaintsRows[0]?.cnt ?? 0,
    overdueComplaints: overdueComplaintsRows[0]?.cnt ?? 0,
    openNcp: openNcpRows[0]?.cnt ?? 0,
    blockedLots: blockedLotsRows[0]?.cnt ?? 0,
    capaOverdue: capaOverdueRows[0]?.cnt ?? 0,
    totalNgQty: Number(totalNgRows[0]?.total ?? 0),
    complaintByCustomer: complaintByCustomerRows,
    complaintByProduct: complaintByProductRows,
    complaintBySeverity: complaintBySeverityRows,
    ncpByStatus: ncpByStatusRows,
    capaByStatus: capaByStatusRows,
  });
});

export default router;
