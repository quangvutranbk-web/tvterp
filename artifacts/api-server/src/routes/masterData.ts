import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import {
  db,
  companyInfoTable,
  unitsTable,
  ngDefectTypesTable,
  materialTypesTable,
  productGroupsTable,
  warehousesTable,
  productVersionsTable,
  customerPriceHistoryTable,
} from "@workspace/db";
import {
  GetCompanyInfoResponse,
  UpdateCompanyInfoBody,
  UpdateCompanyInfoResponse,
  ListUnitsResponse,
  CreateUnitBody,
  UpdateUnitParams,
  UpdateUnitBody,
  UpdateUnitResponse,
  DeleteUnitParams,
  ListNgDefectTypesResponse,
  CreateNgDefectTypeBody,
  UpdateNgDefectTypeParams,
  UpdateNgDefectTypeBody,
  UpdateNgDefectTypeResponse,
  DeleteNgDefectTypeParams,
  ListMaterialTypesResponse,
  CreateMaterialTypeBody,
  UpdateMaterialTypeParams,
  UpdateMaterialTypeBody,
  UpdateMaterialTypeResponse,
  DeleteMaterialTypeParams,
  ListProductGroupsResponse,
  CreateProductGroupBody,
  UpdateProductGroupParams,
  UpdateProductGroupBody,
  UpdateProductGroupResponse,
  DeleteProductGroupParams,
  ListWarehousesResponse,
  CreateWarehouseBody,
  UpdateWarehouseParams,
  UpdateWarehouseBody,
  UpdateWarehouseResponse,
  DeleteWarehouseParams,
  ListProductVersionsParams,
  ListProductVersionsResponse,
  CreateProductVersionParams,
  CreateProductVersionBody,
  UpdateProductVersionParams,
  UpdateProductVersionBody,
  UpdateProductVersionResponse,
  DeleteProductVersionParams,
  ListCustomerPriceHistoryQueryParams,
  ListCustomerPriceHistoryResponse,
  CreateCustomerPriceHistoryBody,
  DeleteCustomerPriceHistoryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// ─── Company Info ─────────────────────────────────────────────────────────────

router.get("/company-info", async (_req, res): Promise<void> => {
  let [row] = await db.select().from(companyInfoTable).limit(1);
  if (!row) {
    const [created] = await db
      .insert(companyInfoTable)
      .values({ name: "Thiên Việt Thanh" })
      .returning();
    row = created;
  }
  res.json(GetCompanyInfoResponse.parse(row));
});

router.patch("/company-info", async (req, res): Promise<void> => {
  const body = UpdateCompanyInfoBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  let [row] = await db.select().from(companyInfoTable).limit(1);
  if (!row) {
    const [created] = await db
      .insert(companyInfoTable)
      .values({ name: "Thiên Việt Thanh", ...body.data })
      .returning();
    res.json(UpdateCompanyInfoResponse.parse(created));
    return;
  }
  const [updated] = await db
    .update(companyInfoTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(companyInfoTable.id, row.id))
    .returning();
  res.json(UpdateCompanyInfoResponse.parse(updated));
});

// ─── Units ────────────────────────────────────────────────────────────────────

router.get("/units", async (_req, res): Promise<void> => {
  const rows = await db.select().from(unitsTable).orderBy(unitsTable.code);
  res.json(ListUnitsResponse.parse(rows));
});

router.post("/units", async (req, res): Promise<void> => {
  const body = CreateUnitBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(unitsTable).values(body.data).returning();
  res.status(201).json(row);
});

router.patch("/units/:id", async (req, res): Promise<void> => {
  const params = UpdateUnitParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateUnitBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(unitsTable)
    .set(body.data)
    .where(eq(unitsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy đơn vị tính" });
    return;
  }
  res.json(UpdateUnitResponse.parse(row));
});

router.delete("/units/:id", async (req, res): Promise<void> => {
  const params = DeleteUnitParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(unitsTable).where(eq(unitsTable.id, params.data.id));
  res.sendStatus(204);
});

// ─── NG Defect Types ──────────────────────────────────────────────────────────

router.get("/ng-defect-types", async (_req, res): Promise<void> => {
  const rows = await db.select().from(ngDefectTypesTable).orderBy(ngDefectTypesTable.code);
  res.json(ListNgDefectTypesResponse.parse(rows));
});

router.post("/ng-defect-types", async (req, res): Promise<void> => {
  const body = CreateNgDefectTypeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(ngDefectTypesTable).values(body.data).returning();
  res.status(201).json(row);
});

router.patch("/ng-defect-types/:id", async (req, res): Promise<void> => {
  const params = UpdateNgDefectTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateNgDefectTypeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(ngDefectTypesTable)
    .set(body.data)
    .where(eq(ngDefectTypesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy loại lỗi NG" });
    return;
  }
  res.json(UpdateNgDefectTypeResponse.parse(row));
});

router.delete("/ng-defect-types/:id", async (req, res): Promise<void> => {
  const params = DeleteNgDefectTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(ngDefectTypesTable).where(eq(ngDefectTypesTable.id, params.data.id));
  res.sendStatus(204);
});

// ─── Material Types ───────────────────────────────────────────────────────────

router.get("/material-types", async (_req, res): Promise<void> => {
  const rows = await db.select().from(materialTypesTable).orderBy(materialTypesTable.code);
  res.json(ListMaterialTypesResponse.parse(rows));
});

router.post("/material-types", async (req, res): Promise<void> => {
  const body = CreateMaterialTypeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(materialTypesTable).values(body.data).returning();
  res.status(201).json(row);
});

router.patch("/material-types/:id", async (req, res): Promise<void> => {
  const params = UpdateMaterialTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMaterialTypeBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(materialTypesTable)
    .set(body.data)
    .where(eq(materialTypesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy loại vật liệu" });
    return;
  }
  res.json(UpdateMaterialTypeResponse.parse(row));
});

router.delete("/material-types/:id", async (req, res): Promise<void> => {
  const params = DeleteMaterialTypeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(materialTypesTable).where(eq(materialTypesTable.id, params.data.id));
  res.sendStatus(204);
});

// ─── Product Groups ───────────────────────────────────────────────────────────

router.get("/product-groups", async (_req, res): Promise<void> => {
  const rows = await db.select().from(productGroupsTable).orderBy(productGroupsTable.code);
  res.json(ListProductGroupsResponse.parse(rows));
});

router.post("/product-groups", async (req, res): Promise<void> => {
  const body = CreateProductGroupBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(productGroupsTable).values(body.data).returning();
  res.status(201).json(row);
});

router.patch("/product-groups/:id", async (req, res): Promise<void> => {
  const params = UpdateProductGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProductGroupBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(productGroupsTable)
    .set(body.data)
    .where(eq(productGroupsTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy nhóm sản phẩm" });
    return;
  }
  res.json(UpdateProductGroupResponse.parse(row));
});

router.delete("/product-groups/:id", async (req, res): Promise<void> => {
  const params = DeleteProductGroupParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(productGroupsTable).where(eq(productGroupsTable.id, params.data.id));
  res.sendStatus(204);
});

// ─── Warehouses ───────────────────────────────────────────────────────────────

router.get("/warehouses", async (_req, res): Promise<void> => {
  const rows = await db.select().from(warehousesTable).orderBy(warehousesTable.code);
  res.json(ListWarehousesResponse.parse(rows));
});

router.post("/warehouses", async (req, res): Promise<void> => {
  const body = CreateWarehouseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(warehousesTable).values(body.data).returning();
  res.status(201).json(row);
});

router.patch("/warehouses/:id", async (req, res): Promise<void> => {
  const params = UpdateWarehouseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateWarehouseBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(warehousesTable)
    .set(body.data)
    .where(eq(warehousesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy kho" });
    return;
  }
  res.json(UpdateWarehouseResponse.parse(row));
});

router.delete("/warehouses/:id", async (req, res): Promise<void> => {
  const params = DeleteWarehouseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(warehousesTable).where(eq(warehousesTable.id, params.data.id));
  res.sendStatus(204);
});

// ─── Product Versions ─────────────────────────────────────────────────────────

router.get("/products/:productId/versions", async (req, res): Promise<void> => {
  const params = ListProductVersionsParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const rows = await db
    .select()
    .from(productVersionsTable)
    .where(eq(productVersionsTable.productId, params.data.productId))
    .orderBy(productVersionsTable.version);
  res.json(ListProductVersionsResponse.parse(rows));
});

router.post("/products/:productId/versions", async (req, res): Promise<void> => {
  const params = CreateProductVersionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = CreateProductVersionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const existing = await db
    .select()
    .from(productVersionsTable)
    .where(eq(productVersionsTable.productId, params.data.productId))
    .orderBy(productVersionsTable.version);
  const nextVersion = existing.length + 1;
  const [row] = await db
    .insert(productVersionsTable)
    .values({ ...body.data, productId: params.data.productId, version: nextVersion })
    .returning();
  res.status(201).json(row);
});

router.patch("/products/:productId/versions/:id", async (req, res): Promise<void> => {
  const params = UpdateProductVersionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateProductVersionBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(productVersionsTable)
    .set(body.data)
    .where(
      and(
        eq(productVersionsTable.id, params.data.id),
        eq(productVersionsTable.productId, params.data.productId),
      ),
    )
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy phiên bản sản phẩm" });
    return;
  }
  res.json(UpdateProductVersionResponse.parse(row));
});

router.delete("/products/:productId/versions/:id", async (req, res): Promise<void> => {
  const params = DeleteProductVersionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(productVersionsTable)
    .where(
      and(
        eq(productVersionsTable.id, params.data.id),
        eq(productVersionsTable.productId, params.data.productId),
      ),
    );
  res.sendStatus(204);
});

// ─── Customer Price History ───────────────────────────────────────────────────

router.get("/customer-price-history", async (req, res): Promise<void> => {
  const query = ListCustomerPriceHistoryQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const conditions = [];
  if (query.data.customerId) {
    conditions.push(eq(customerPriceHistoryTable.customerId, query.data.customerId));
  }
  if (query.data.productId) {
    conditions.push(eq(customerPriceHistoryTable.productId, query.data.productId));
  }
  const rows =
    conditions.length > 0
      ? await db
          .select()
          .from(customerPriceHistoryTable)
          .where(and(...conditions))
          .orderBy(customerPriceHistoryTable.createdAt)
      : await db
          .select()
          .from(customerPriceHistoryTable)
          .orderBy(customerPriceHistoryTable.createdAt);
  res.json(ListCustomerPriceHistoryResponse.parse(rows));
});

router.post("/customer-price-history", async (req, res): Promise<void> => {
  const body = CreateCustomerPriceHistoryBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db.insert(customerPriceHistoryTable).values(body.data).returning();
  res.status(201).json(row);
});

router.delete("/customer-price-history/:id", async (req, res): Promise<void> => {
  const params = DeleteCustomerPriceHistoryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(customerPriceHistoryTable)
    .where(eq(customerPriceHistoryTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
