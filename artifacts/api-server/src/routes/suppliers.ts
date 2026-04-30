import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, suppliersTable } from "@workspace/db";
import {
  CreateSupplierBody,
  GetSupplierParams,
  UpdateSupplierParams,
  UpdateSupplierBody,
  DeleteSupplierParams,
  ListSuppliersResponse,
  GetSupplierResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function fmt(row: typeof suppliersTable.$inferSelect) {
  return { ...row, creditLimit: row.creditLimit !== null ? Number(row.creditLimit) : null };
}

router.get("/suppliers", async (req, res) => {
  const rows = await db.select().from(suppliersTable).orderBy(suppliersTable.code);
  res.json(ListSuppliersResponse.parse(rows.map(fmt)));
});

router.post("/suppliers", async (req, res) => {
  const body = CreateSupplierBody.parse(req.body);
  const [row] = await db.insert(suppliersTable).values({
    code: body.code,
    name: body.name,
    contact: body.contact ?? null,
    phone: body.phone ?? null,
    email: body.email ?? null,
    address: body.address ?? null,
    taxCode: body.taxCode ?? null,
    paymentTerms: body.paymentTerms ?? null,
    creditLimit: body.creditLimit != null ? String(body.creditLimit) : null,
    notes: body.notes ?? null,
  }).returning();
  res.status(201).json(GetSupplierResponse.parse(fmt(row)));
});

router.get("/suppliers/:id", async (req, res): Promise<void> => {
  const { id } = GetSupplierParams.parse({ id: Number(req.params.id) });
  const [row] = await db.select().from(suppliersTable).where(eq(suppliersTable.id, id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(GetSupplierResponse.parse(fmt(row)));
});

router.put("/suppliers/:id", async (req, res): Promise<void> => {
  const { id } = UpdateSupplierParams.parse({ id: Number(req.params.id) });
  const body = UpdateSupplierBody.parse(req.body);
  const [row] = await db.update(suppliersTable).set({
    code: body.code,
    name: body.name,
    contact: body.contact ?? null,
    phone: body.phone ?? null,
    email: body.email ?? null,
    address: body.address ?? null,
    taxCode: body.taxCode ?? null,
    paymentTerms: body.paymentTerms ?? null,
    creditLimit: body.creditLimit != null ? String(body.creditLimit) : null,
    notes: body.notes ?? null,
  }).where(eq(suppliersTable.id, id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(GetSupplierResponse.parse(fmt(row)));
});

router.delete("/suppliers/:id", async (req, res) => {
  const { id } = DeleteSupplierParams.parse({ id: Number(req.params.id) });
  await db.delete(suppliersTable).where(eq(suppliersTable.id, id));
  res.status(204).send();
});

export default router;
