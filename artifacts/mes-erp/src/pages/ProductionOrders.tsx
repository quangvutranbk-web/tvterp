import { useState } from "react";
import {
  useListProductionOrders,
  useListProducts,
  useListMachines,
  useListMolds,
  useListWorkers,
  useCreateProductionOrder,
  useUpdateProductionOrder,
  useDeleteProductionOrder,
  getListProductionOrdersQueryKey,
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
import { Plus, Trash2, Play, Square, CheckCircle2, Download } from "lucide-react";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const STATUS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  planned: { label: "Đã lên KH", variant: "secondary" },
  running: { label: "Đang chạy", variant: "default" },
  completed: { label: "Hoàn thành", variant: "outline" },
  cancelled: { label: "Đã hủy", variant: "destructive" },
};

export function ProductionOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const params = statusFilter !== "all" ? { status: statusFilter as any } : undefined;
  const { data: orders, isLoading } = useListProductionOrders(params);
  const { data: products } = useListProducts();
  const { data: machines } = useListMachines();
  const { data: molds } = useListMolds();
  const { data: workers } = useListWorkers();
  const createMut = useCreateProductionOrder();
  const updateMut = useUpdateProductionOrder();
  const deleteMut = useDeleteProductionOrder();

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [productId, setProductId] = useState("");
  const [machineId, setMachineId] = useState("");
  const [moldId, setMoldId] = useState("");
  const [workerId, setWorkerId] = useState("");
  const [targetQty, setTargetQty] = useState("");
  const [startDate, setStartDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd"));

  const reset = () => { setCode(""); setProductId(""); setMachineId(""); setMoldId(""); setWorkerId(""); setTargetQty(""); };

  const handleCreate = async () => {
    if (!code || !productId || !targetQty) return;
    await createMut.mutateAsync({
      data: {
        code, productId: Number(productId),
        machineId: machineId ? Number(machineId) : null,
        moldId: moldId ? Number(moldId) : null,
        workerId: workerId ? Number(workerId) : null,
        targetQty: Number(targetQty), okQty: 0, ngQty: 0,
        status: "planned", startDate, endDate, notes: null,
        customerOrderId: null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    reset();
    setOpen(false);
  };

  const setStatus = async (o: any, status: string) => {
    await updateMut.mutateAsync({
      id: o.id,
      data: {
        ...o,
        status,
        startDate: typeof o.startDate === "string" ? o.startDate : new Date(o.startDate).toISOString(),
        endDate: typeof o.endDate === "string" ? o.endDate : new Date(o.endDate).toISOString(),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa lệnh sản xuất này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Lệnh sản xuất</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { window.location.href = `${BASE}/api/production-orders/export`; }}>
            <Download className="mr-2 h-4 w-4" /> Xuất Excel
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="planned">Đã lên KH</SelectItem>
              <SelectItem value="running">Đang chạy</SelectItem>
              <SelectItem value="completed">Hoàn thành</SelectItem>
              <SelectItem value="cancelled">Đã hủy</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Tạo lệnh</Button></DialogTrigger>
            <DialogContent className="max-w-xl">
              <DialogHeader><DialogTitle>Lệnh sản xuất mới</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Mã LSX</Label><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="LSX-2026-XXXX" /></div>
                  <div><Label>SL mục tiêu</Label><Input type="number" value={targetQty} onChange={(e) => setTargetQty(e.target.value)} /></div>
                </div>
                <div><Label>Sản phẩm</Label>
                  <Select value={productId} onValueChange={setProductId}>
                    <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                    <SelectContent>{products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div><Label>Máy</Label>
                    <Select value={machineId} onValueChange={setMachineId}>
                      <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                      <SelectContent>{machines?.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Khuôn</Label>
                    <Select value={moldId} onValueChange={setMoldId}>
                      <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                      <SelectContent>{molds?.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Công nhân</Label>
                    <Select value={workerId} onValueChange={setWorkerId}>
                      <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                      <SelectContent>{workers?.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.fullName}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Bắt đầu</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
                  <div><Label>Kết thúc</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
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

      <Card>
        <CardHeader><CardTitle>Danh sách lệnh sản xuất</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã LSX</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Máy</TableHead>
                <TableHead>Mục tiêu</TableHead>
                <TableHead>OK / NG</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.map((o) => {
                const s = STATUS[o.status] ?? { label: o.status, variant: "secondary" as const };
                return (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono">{o.code}</TableCell>
                    <TableCell>{o.productSku} — {o.productName}</TableCell>
                    <TableCell className="font-mono">{o.machineCode ?? "-"}</TableCell>
                    <TableCell>{o.targetQty.toLocaleString("vi-VN")}</TableCell>
                    <TableCell><span className="text-emerald-600 font-semibold">{o.okQty}</span> / <span className="text-destructive">{o.ngQty}</span></TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-xs">{format(new Date(o.startDate), "dd/MM")} → {format(new Date(o.endDate), "dd/MM")}</TableCell>
                    <TableCell className="text-right">
                      {o.status === "planned" && <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600" onClick={() => setStatus(o, "running")}><Play className="h-4 w-4" /></Button>}
                      {o.status === "running" && <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600" onClick={() => setStatus(o, "completed")}><CheckCircle2 className="h-4 w-4" /></Button>}
                      {o.status !== "completed" && o.status !== "cancelled" && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setStatus(o, "cancelled")}><Square className="h-4 w-4" /></Button>}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(o.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!orders || orders.length === 0) && (
                <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
