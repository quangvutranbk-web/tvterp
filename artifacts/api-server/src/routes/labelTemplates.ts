import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, labelTemplatesTable } from "@workspace/db";
import {
  CreateLabelTemplateBody,
  UpdateLabelTemplateBody,
  UpdateLabelTemplateParams,
  DeleteLabelTemplateParams,
  GetLabelTemplateParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/label-templates", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(labelTemplatesTable)
    .orderBy(labelTemplatesTable.id);
  res.json(rows);
});

router.post("/label-templates", async (req, res): Promise<void> => {
  const parsed = CreateLabelTemplateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [row] = await db
    .insert(labelTemplatesTable)
    .values({
      name: parsed.data.name,
      fileData: parsed.data.fileData,
      mappingJson: parsed.data.mappingJson,
    })
    .returning();
  res.status(201).json(row);
});

router.get("/label-templates/:id", async (req, res): Promise<void> => {
  const params = GetLabelTemplateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [row] = await db
    .select()
    .from(labelTemplatesTable)
    .where(eq(labelTemplatesTable.id, params.data.id));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy mẫu tem" });
    return;
  }
  res.json(row);
});

router.put("/label-templates/:id", async (req, res): Promise<void> => {
  const params = UpdateLabelTemplateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateLabelTemplateBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const [row] = await db
    .update(labelTemplatesTable)
    .set({
      name: body.data.name,
      fileData: body.data.fileData,
      mappingJson: body.data.mappingJson,
    })
    .where(eq(labelTemplatesTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy mẫu tem" });
    return;
  }
  res.json(row);
});

router.delete("/label-templates/:id", async (req, res): Promise<void> => {
  const params = DeleteLabelTemplateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db
    .delete(labelTemplatesTable)
    .where(eq(labelTemplatesTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
