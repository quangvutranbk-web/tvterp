import { useState } from "react";
import {
  useListMachineLoans, useListMachines, useCreateMachineLoan, useUpdateMachineLoan, useDeleteMachineLoan,
  getListMachineLoansQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, DollarSign } from "lucide-react";

type LoanForm = {
  machineId: string; totalLoan: string; monthlyPayment: string;
  interestRate: string; remainingBalance: string; startDate: string; notes: string;
};
const empty: LoanForm = {
  machineId: "", totalLoan: "", monthlyPayment: "",
  interestRate: "0", remainingBalance: "", startDate: new Date().toISOString().slice(0, 10), notes: "",
};

function fmt(n: number) { return n.toLocaleString("vi-VN"); }

export function MachineLoanManagement() {
  const qc = useQueryClient();
  const { data: loans, isLoading } = useListMachineLoans();
  const { data: machines } = useListMachines();
  const createMut = useCreateMachineLoan();
  const updateMut = useUpdateMachineLoan();
  const deleteMut = useDeleteMachineLoan();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<LoanForm>(empty);
  const setF = (k: keyof LoanForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const machineById = new Map((machines ?? []).map((m) => [m.id, m]));

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (l: any) => {
    setEditId(l.id);
    setForm({
      machineId: String(l.machineId),
      totalLoan: String(l.totalLoan),
      monthlyPayment: String(l.monthlyPayment),
      interestRate: String(l.interestRate),
      remainingBalance: String(l.remainingBalance),
      startDate: new Date(l.startDate).toISOString().slice(0, 10),
      notes: l.notes ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.machineId || !form.totalLoan) return;
    const payload = {
      machineId: Number(form.machineId),
      totalLoan: Number(form.totalLoan),
      monthlyPayment: Number(form.monthlyPayment),
      interestRate: Number(form.interestRate),
      remainingBalance: Number(form.remainingBalance),
      startDate: new Date(form.startDate).toISOString(),
      notes: form.notes || null,
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload });
    else await createMut.mutateAsync({ data: payload });
    await qc.invalidateQueries({ queryKey: getListMachineLoansQueryKey() });
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa khoản vay này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMachineLoansQueryKey() });
  };

  const totalLoans = (loans ?? []).reduce((s, l) => s + Number(l.totalLoan), 0);
  const totalMonthly = (loans ?? []).reduce((s, l) => s + Number(l.monthlyPayment), 0);
  const totalRemaining = (loans ?? []).reduce((s, l) => s + Number(l.remainingBalance), 0);

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Quản lý Trả góp Máy</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm khoản vay</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Tổng vay</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{fmt(totalLoans)} đ</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Trả hàng tháng</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-orange-600">{fmt(totalMonthly)} đ</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Còn lại</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-red-600">{fmt(totalRemaining)} đ</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign className="h-5 w-5" />Danh sách khoản vay máy ({loans?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Máy</TableHead>
                <TableHead className="text-right">Tổng vay (đ)</TableHead>
                <TableHead className="text-right">Trả/tháng (đ)</TableHead>
                <TableHead className="text-right">Lãi suất (%)</TableHead>
                <TableHead className="text-right">Còn lại (đ)</TableHead>
                <TableHead>Ngày bắt đầu</TableHead>
                <TableHead>Tình trạng</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loans?.map((l) => {
                const machine = machineById.get(l.machineId);
                const paidRatio = Number(l.totalLoan) > 0
                  ? ((Number(l.totalLoan) - Number(l.remainingBalance)) / Number(l.totalLoan)) * 100
                  : 0;
                return (
                  <TableRow key={l.id}>
                    <TableCell className="font-medium">{machine ? `${machine.code} - ${machine.name}` : `Máy #${l.machineId}`}</TableCell>
                    <TableCell className="text-right">{fmt(Number(l.totalLoan))}</TableCell>
                    <TableCell className="text-right font-medium text-orange-600">{fmt(Number(l.monthlyPayment))}</TableCell>
                    <TableCell className="text-right">{Number(l.interestRate)}%</TableCell>
                    <TableCell className="text-right font-medium text-red-600">{fmt(Number(l.remainingBalance))}</TableCell>
                    <TableCell>{new Date(l.startDate).toLocaleDateString("vi-VN")}</TableCell>
                    <TableCell>
                      <Badge variant={Number(l.remainingBalance) <= 0 ? "secondary" : "destructive"}>
                        {Number(l.remainingBalance) <= 0 ? "Đã trả xong" : `Còn ${Math.round(100 - paidRatio)}%`}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(l)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(l.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!loans || loans.length === 0) && (
                <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground">Không có dữ liệu khoản vay</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật khoản vay" : "Thêm khoản vay máy"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div>
              <Label>Máy</Label>
              <Select value={form.machineId} onValueChange={(v) => setF("machineId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn máy" /></SelectTrigger>
                <SelectContent>
                  {(machines ?? []).map((m) => (
                    <SelectItem key={m.id} value={String(m.id)}>{m.code} - {m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Tổng tiền vay (đ)</Label><Input type="number" value={form.totalLoan} onChange={(e) => setF("totalLoan", e.target.value)} /></div>
              <div><Label>Trả hàng tháng (đ)</Label><Input type="number" value={form.monthlyPayment} onChange={(e) => setF("monthlyPayment", e.target.value)} /></div>
              <div><Label>Lãi suất (%/năm)</Label><Input type="number" value={form.interestRate} onChange={(e) => setF("interestRate", e.target.value)} /></div>
              <div><Label>Còn lại (đ)</Label><Input type="number" value={form.remainingBalance} onChange={(e) => setF("remainingBalance", e.target.value)} /></div>
            </div>
            <div><Label>Ngày bắt đầu</Label><Input type="date" value={form.startDate} onChange={(e) => setF("startDate", e.target.value)} /></div>
            <div><Label>Ghi chú</Label><Input value={form.notes} onChange={(e) => setF("notes", e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
