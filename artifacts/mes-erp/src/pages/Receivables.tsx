import { useState } from "react";
import {
  useListReceivables,
  useListCustomers,
  useCreateReceivable,
  useUpdateReceivable,
  useDeleteReceivable,
  getListReceivablesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, DollarSign, Download } from "lucide-react";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const STATUS: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  unpaid: { label: "Chưa thu", variant: "secondary" },
  partial: { label: "Thu một phần", variant: "default" },
  paid: { label: "Đã thu đủ", variant: "outline" },
  overdue: { label: "Quá hạn", variant: "destructive" },
};

export function Receivables() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const params = statusFilter !== "all" ? { status: statusFilter as any } : undefined;
  const { data: receivables, isLoading } = useListReceivables(params);
  const { data: customers } = useListCustomers();
  const createMut = useCreateReceivable();
  const updateMut = useUpdateReceivable();
  const deleteMut = useDeleteReceivable();

  const [open, setOpen] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [issueDate, setIssueDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [dueDate, setDueDate] = useState(format(new Date(Date.now() + 30 * 86400000), "yyyy-MM-dd"));

  const [payOpen, setPayOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<any>(null);
  const [payAmount, setPayAmount] = useState("");

  const reset = () => { setInvoiceNumber(""); setCustomerId(""); setAmount(""); setPaidAmount("0"); };

  const handleCreate = async () => {
    if (!invoiceNumber || !customerId || !amount) return;
    await createMut.mutateAsync({
      data: {
        invoiceNumber, customerId: Number(customerId), customerOrderId: null,
        amount: Number(amount), paidAmount: Number(paidAmount),
        issueDate, dueDate, status: "unpaid", notes: null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListReceivablesQueryKey() });
    reset(); setOpen(false);
  };

  const openPay = (r: any) => { setPayTarget(r); setPayAmount(""); setPayOpen(true); };
  const handlePay = async () => {
    if (!payTarget || !payAmount) return;
    const newPaid = Number(payTarget.paidAmount) + Number(payAmount);
    await updateMut.mutateAsync({
      id: payTarget.id,
      data: {
        invoiceNumber: payTarget.invoiceNumber,
        customerOrderId: payTarget.customerOrderId,
        customerId: payTarget.customerId,
        amount: Number(payTarget.amount),
        paidAmount: newPaid,
        issueDate: typeof payTarget.issueDate === "string" ? payTarget.issueDate : new Date(payTarget.issueDate).toISOString(),
        dueDate: typeof payTarget.dueDate === "string" ? payTarget.dueDate : new Date(payTarget.dueDate).toISOString(),
        status: payTarget.status,
        notes: payTarget.notes,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListReceivablesQueryKey() });
    setPayOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa hóa đơn này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListReceivablesQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  const total = (receivables ?? []).reduce((s: number, r: any) => s + Number(r.amount), 0);
  const collected = (receivables ?? []).reduce((s: number, r: any) => s + Number(r.paidAmount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Công nợ</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { window.location.href = `${BASE}/api/receivables/export`; }}>
            <Download className="mr-2 h-4 w-4" /> Xuất Excel
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="unpaid">Chưa thu</SelectItem>
              <SelectItem value="partial">Thu một phần</SelectItem>
              <SelectItem value="paid">Đã thu đủ</SelectItem>
              <SelectItem value="overdue">Quá hạn</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Hóa đơn mới</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Hóa đơn mới</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-2">
                <div><Label>Số hóa đơn</Label><Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} placeholder="HD-2026-XXXX" /></div>
                <div><Label>Khách hàng</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger><SelectValue placeholder="Chọn KH" /></SelectTrigger>
                    <SelectContent>{customers?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Số tiền</Label><Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
                  <div><Label>Đã thu</Label><Input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} /></div>
                  <div><Label>Ngày phát hành</Label><Input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} /></div>
                  <div><Label>Hạn thanh toán</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
                <Button onClick={handleCreate} disabled={createMut.isPending}>Lưu</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="pt-6"><div className="text-sm text-muted-foreground">Tổng phải thu</div><div className="text-2xl font-bold mt-1">{total.toLocaleString("vi-VN")} ₫</div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-sm text-muted-foreground">Đã thu</div><div className="text-2xl font-bold mt-1 text-emerald-600">{collected.toLocaleString("vi-VN")} ₫</div></CardContent></Card>
        <Card><CardContent className="pt-6"><div className="text-sm text-muted-foreground">Còn lại</div><div className="text-2xl font-bold mt-1 text-destructive">{(total - collected).toLocaleString("vi-VN")} ₫</div></CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách hóa đơn</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số HĐ</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead className="text-right">Số tiền</TableHead>
                <TableHead className="text-right">Đã thu</TableHead>
                <TableHead className="text-right">Còn lại</TableHead>
                <TableHead>Phát hành</TableHead>
                <TableHead>Hạn</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receivables?.map((r: any) => {
                const s = STATUS[r.status] ?? { label: r.status, variant: "secondary" as const };
                const remain = Number(r.amount) - Number(r.paidAmount);
                return (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono">{r.invoiceNumber}</TableCell>
                    <TableCell>{r.customerName}</TableCell>
                    <TableCell className="text-right font-mono">{Number(r.amount).toLocaleString("vi-VN")} ₫</TableCell>
                    <TableCell className="text-right font-mono text-emerald-600">{Number(r.paidAmount).toLocaleString("vi-VN")} ₫</TableCell>
                    <TableCell className="text-right font-mono text-destructive">{remain.toLocaleString("vi-VN")} ₫</TableCell>
                    <TableCell>{format(new Date(r.issueDate), "dd/MM/yy")}</TableCell>
                    <TableCell>{format(new Date(r.dueDate), "dd/MM/yy")}</TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-right">
                      {remain > 0 && <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600" onClick={() => openPay(r)}><DollarSign className="h-4 w-4" /></Button>}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!receivables || receivables.length === 0) && (
                <TableRow><TableCell colSpan={9} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Thu tiền — {payTarget?.invoiceNumber}</DialogTitle></DialogHeader>
          <div className="py-2 space-y-4">
            <div className="text-sm">Còn lại: <span className="font-bold">{payTarget ? (Number(payTarget.amount) - Number(payTarget.paidAmount)).toLocaleString("vi-VN") : 0} ₫</span></div>
            <div><Label>Số tiền thu</Label><Input type="number" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPayOpen(false)}>Hủy</Button>
            <Button onClick={handlePay} disabled={updateMut.isPending}>Xác nhận</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
