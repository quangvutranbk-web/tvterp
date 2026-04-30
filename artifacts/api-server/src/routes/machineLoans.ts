import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, machineLoansTable } from "@workspace/db";
import {
  ListMachineLoansResponse,
  ListMachineLoansResponseItem,
  CreateMachineLoanBody,
  UpdateMachineLoanParams,
  UpdateMachineLoanBody,
  DeleteMachineLoanParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/machine-loans", async (_req, res): Promise<void> => {
  const rows = await db.select().from(machineLoansTable).orderBy(machineLoansTable.id);
  res.json(ListMachineLoansResponse.parse(rows));
});

router.post("/machine-loans", async (req, res): Promise<void> => {
  const parsed = CreateMachineLoanBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const vals = {
    ...parsed.data,
    totalLoan: String(parsed.data.totalLoan),
    monthlyPayment: String(parsed.data.monthlyPayment),
    interestRate: String(parsed.data.interestRate),
    remainingBalance: String(parsed.data.remainingBalance),
  };
  const [row] = await db.insert(machineLoansTable).values(vals).returning();
  res.status(201).json(ListMachineLoansResponseItem.parse(row));
});

router.patch("/machine-loans/:id", async (req, res): Promise<void> => {
  const params = UpdateMachineLoanParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = UpdateMachineLoanBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const updateVals: Record<string, unknown> = { ...body.data };
  if (typeof updateVals.totalLoan === "number") updateVals.totalLoan = String(updateVals.totalLoan);
  if (typeof updateVals.monthlyPayment === "number") updateVals.monthlyPayment = String(updateVals.monthlyPayment);
  if (typeof updateVals.interestRate === "number") updateVals.interestRate = String(updateVals.interestRate);
  if (typeof updateVals.remainingBalance === "number") updateVals.remainingBalance = String(updateVals.remainingBalance);
  const [row] = await db
    .update(machineLoansTable)
    .set(updateVals as any)
    .where(eq(machineLoansTable.id, params.data.id))
    .returning();
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy khoản vay" });
    return;
  }
  res.json(ListMachineLoansResponseItem.parse(row));
});

router.delete("/machine-loans/:id", async (req, res): Promise<void> => {
  const params = DeleteMachineLoanParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(machineLoansTable).where(eq(machineLoansTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
