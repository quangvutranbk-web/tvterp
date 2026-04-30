import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, isoFormsTable, isoFormRevisionsTable, isoFormUsageLogsTable } from "@workspace/db";

const router: IRouter = Router();

async function buildForm(id: number) {
  const [form] = await db.select().from(isoFormsTable).where(eq(isoFormsTable.id, id));
  if (!form) return null;
  const revisions = await db.select().from(isoFormRevisionsTable).where(eq(isoFormRevisionsTable.formId, id)).orderBy(desc(isoFormRevisionsTable.createdAt));
  const usageLogs = await db.select().from(isoFormUsageLogsTable).where(eq(isoFormUsageLogsTable.formId, id)).orderBy(desc(isoFormUsageLogsTable.scannedAt));
  return {
    ...form,
    effectiveDate: form.effectiveDate?.toISOString() ?? null,
    reviewDate: form.reviewDate?.toISOString() ?? null,
    createdAt: form.createdAt.toISOString(),
    updatedAt: form.updatedAt.toISOString(),
    revisions: revisions.map((r) => ({
      ...r,
      approvedAt: r.approvedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    })),
    usageLogs: usageLogs.map((u) => ({
      ...u,
      scannedAt: u.scannedAt.toISOString(),
    })),
  };
}

function determineValidity(form: { status: string; reviewDate: string | null; effectiveDate: string | null }) {
  if (form.status === "obsolete") return "Obsolete";
  if (form.status !== "effective") return "Invalid";
  const now = new Date();
  if (form.reviewDate && new Date(form.reviewDate) < now) return "Expired";
  return "Valid";
}

router.get("/iso-forms", async (req, res) => {
  const rows = await db.select({ id: isoFormsTable.id }).from(isoFormsTable).orderBy(desc(isoFormsTable.createdAt));
  const results = (await Promise.all(rows.map((r) => buildForm(r.id)))).filter(Boolean);
  res.json(results);
});

router.post("/iso-forms", async (req, res) => {
  const body = req.body as {
    formCode: string; formName: string; department: string; isoStandard: string;
    version: string; effectiveDate?: string | null; reviewDate?: string | null;
    status: string; approver?: string | null; fileUrl?: string | null; notes?: string | null;
    revisions?: { version: string; changeDescription: string; changedBy: string; approvedBy?: string | null; approvedAt?: string | null }[];
  };

  // Generate QR code URL (will be the validation URL)
  const [newForm] = await db.insert(isoFormsTable).values({
    formCode: body.formCode,
    formName: body.formName,
    department: body.department,
    isoStandard: body.isoStandard,
    version: body.version,
    effectiveDate: body.effectiveDate ? new Date(body.effectiveDate) : null,
    reviewDate: body.reviewDate ? new Date(body.reviewDate) : null,
    status: body.status,
    approver: body.approver ?? null,
    fileUrl: body.fileUrl ?? null,
    notes: body.notes ?? null,
  }).returning();

  // Set QR code to point to validation page
  const qrValue = `/iso-validate/${newForm.id}`;
  await db.update(isoFormsTable).set({ qrCode: qrValue, updatedAt: new Date() }).where(eq(isoFormsTable.id, newForm.id));

  if (body.revisions?.length) {
    await db.insert(isoFormRevisionsTable).values(
      body.revisions.map((r) => ({
        formId: newForm.id,
        version: r.version,
        changeDescription: r.changeDescription,
        changedBy: r.changedBy,
        approvedBy: r.approvedBy ?? null,
        approvedAt: r.approvedAt ? new Date(r.approvedAt) : null,
      }))
    );
  }

  const result = await buildForm(newForm.id);
  res.status(201).json(result);
});

router.get("/iso-forms/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const result = await buildForm(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.put("/iso-forms/:id", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const body = req.body as {
    formCode: string; formName: string; department: string; isoStandard: string;
    version: string; effectiveDate?: string | null; reviewDate?: string | null;
    status: string; approver?: string | null; fileUrl?: string | null; notes?: string | null;
    revisions?: { version: string; changeDescription: string; changedBy: string; approvedBy?: string | null; approvedAt?: string | null }[];
  };

  await db.update(isoFormsTable).set({
    formCode: body.formCode,
    formName: body.formName,
    department: body.department,
    isoStandard: body.isoStandard,
    version: body.version,
    effectiveDate: body.effectiveDate ? new Date(body.effectiveDate) : null,
    reviewDate: body.reviewDate ? new Date(body.reviewDate) : null,
    status: body.status,
    approver: body.approver ?? null,
    fileUrl: body.fileUrl ?? null,
    notes: body.notes ?? null,
    updatedAt: new Date(),
  }).where(eq(isoFormsTable.id, id));

  if (body.revisions !== undefined) {
    await db.delete(isoFormRevisionsTable).where(eq(isoFormRevisionsTable.formId, id));
    if (body.revisions.length > 0) {
      await db.insert(isoFormRevisionsTable).values(
        body.revisions.map((r) => ({
          formId: id,
          version: r.version,
          changeDescription: r.changeDescription,
          changedBy: r.changedBy,
          approvedBy: r.approvedBy ?? null,
          approvedAt: r.approvedAt ? new Date(r.approvedAt) : null,
        }))
      );
    }
  }

  const result = await buildForm(id);
  if (!result) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result);
});

router.delete("/iso-forms/:id", async (req, res) => {
  const id = Number(req.params.id);
  await db.delete(isoFormUsageLogsTable).where(eq(isoFormUsageLogsTable.formId, id));
  await db.delete(isoFormRevisionsTable).where(eq(isoFormRevisionsTable.formId, id));
  await db.delete(isoFormsTable).where(eq(isoFormsTable.id, id));
  res.status(204).send();
});

// Public scan endpoint (no auth) — records usage log and returns form info
router.post("/iso-forms/:id/scan", async (req, res): Promise<void> => {
  const id = Number(req.params.id);
  const form = await buildForm(id);
  if (!form) { res.status(404).json({ error: "Not found" }); return; }

  const validity = determineValidity(form);
  await db.insert(isoFormUsageLogsTable).values({
    formId: id,
    scannedBy: req.body?.scannedBy ?? null,
    result: validity,
    note: req.body?.note ?? null,
  });

  res.json({ ...form, scanResult: validity });
});

export default router;
