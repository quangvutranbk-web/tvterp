import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, customerItemMappingsTable } from "@workspace/db";
import {
  ListCustomerItemMappingsQueryParams,
  ListCustomerItemMappingsResponse,
  CreateCustomerItemMappingBody,
  UpdateCustomerItemMappingParams,
  UpdateCustomerItemMappingBody,
  UpdateCustomerItemMappingResponse,
  DeleteCustomerItemMappingParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/customer-item-mappings", async (req, res): Promise<void> => {
  const query = ListCustomerItemMappingsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const rows = query.data.customerId
    ? await db
        .select()
        .from(customerItemMappingsTable)
        .where(eq(customerItemMappingsTable.customerId, query.data.customerId))
        .orderBy(customerItemMappingsTable.id)
    : await db
        .select()
        .from(customerItemMappingsTable)
        .orderBy(customerItemMappingsTable.id);
  res.json(ListCustomerItemMappingsResponse.parse(rows));
});

router.post("/customer-item-mappings", async (req, res): Promise<void> => {
  const parsed = CreateCustomerItemMappingBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(customerItemMappingsTable)
    .values({
      customerId: parsed.data.customerId,
      internalCode: parsed.data.internalCode,
      customerCode: parsed.data.customerCode,
      description: parsed.data.description ?? null,
    })
    .returning();
  res.status(201).json(row);
});

router.put("/customer-item-mappings/:id", async (req, res): Promise<void> => {
  const params = UpdateCustomerItemMappingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateCustomerItemMappingBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(customerItemMappingsTable)
    .set({
      customerId: body.data.customerId,
      internalCode: body.data.internalCode,
      customerCode: body.data.customerCode,
      description: body.data.description ?? null,
    })
    .where(eq(customerItemMappingsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy bảng mã" });
    return;
  }
  res.json(UpdateCustomerItemMappingResponse.parse(row));
});

router.delete("/customer-item-mappings/:id", async (req, res): Promise<void> => {
  const params = DeleteCustomerItemMappingParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(customerItemMappingsTable)
    .where(eq(customerItemMappingsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
