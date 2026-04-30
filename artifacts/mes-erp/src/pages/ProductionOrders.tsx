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
  useReleaseProductionOrder,
  useListMixingInstructions,
  useCreateMixingInstruction,
  useUpdateMixingInstruction,
  useDeleteMixingInstruction,
  useListMaterialFeedings,
  useCreateMaterialFeeding,
  useUpdateMaterialFeeding,
  useDeleteMaterialFeeding,
  getListProductionOrdersQueryKey,
  getListMixingInstructionsQueryKey,
  getListMaterialFeedingsQueryKey,
} from "@workspace/api-client-react";
import type { ProductionOrder } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Plus, Trash2, Play, Square, CheckCircle2, Download, ChevronRight,
  Pause, Send, FlaskConical, Package, Clock, BarChart2, ShieldCheck,
  AlertTriangle, History, Layers,
} from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft: { label: "Nháp", variant: "secondary" },
  released: { label: "Đã phát hành", variant: "outline" },
  running: { label: "Đang chạy", variant: "default" },
  paused: { label: "Tạm dừng", variant: "secondary" },
  completed: { label: "Hoàn thành", variant: "outline" },
  cancelled: { label: "Đã hủy", variant: "destructive" },
};

const MIXING_STATUS: Record<string, string> = {
  draft: "Nháp", released: "Đã duyệt", mixed: "Đã trộn", used: "Đã dùng",
};
const FEEDING_STATUS: Record<string, string> = {
  planned: "Kế hoạch", issued: "Đã cấp", received: "Đã nhận", used: "Đã dùng",
};

function fmtDate(d: string | Date | null | undefined) {
  if (!d) return "—";
  return format(new Date(d), "dd/MM/yyyy", { locale: vi });
}
function fmtNum(n: number | null | undefined) {
  if (n == null) return "—";
  return n.toLocaleString("vi-VN");
}

// ─── Create Order Dialog ─────────────────────────────────────────────────────
function CreateOrderDialog({ products, machines, molds, workers, onCreated }: {
  products: any[]; machines: any[]; molds: any[]; workers: any[];
  onCreated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const createMut = useCreateProductionOrder();
  const [form, setForm] = useState({
    code: "", productId: "", machineId: "", moldId: "", workerId: "",
    plannedQty: "", shift: "",
    plannedStart: format(new Date(), "yyyy-MM-dd"),
    plannedEnd: format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd"),
    customerPo: "", notes: "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.code || !form.productId || !form.plannedQty) return;
    await createMut.mutateAsync({
      data: {
        code: form.code,
        productId: Number(form.productId),
        machineId: form.machineId ? Number(form.machineId) : null,
        moldId: form.moldId ? Number(form.moldId) : null,
        workerId: form.workerId ? Number(form.workerId) : null,
        plannedQty: Number(form.plannedQty),
        okQty: 0, ngQty: 0,
        shift: form.shift || null,
        status: "draft",
        plannedStart: new Date(form.plannedStart).toISOString(),
        plannedEnd: new Date(form.plannedEnd).toISOString(),
        customerPo: form.customerPo || null,
        notes: form.notes || null,
      } as any,
    });
    onCreated();
    setOpen(false);
    setForm({ code: "", productId: "", machineId: "", moldId: "", workerId: "", plannedQty: "", shift: "", plannedStart: format(new Date(), "yyyy-MM-dd"), plannedEnd: format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd"), customerPo: "", notes: "" });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="mr-2 h-4 w-4" /> Tạo lệnh</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Lệnh sản xuất mới</DialogTitle></DialogHeader>
        <div className="grid gap-3 py-2">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Mã LSX *</Label><Input value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="LSX-2026-XXXX" /></div>
            <div><Label>SL kế hoạch *</Label><Input type="number" value={form.plannedQty} onChange={(e) => set("plannedQty", e.target.value)} /></div>
          </div>
          <div><Label>Sản phẩm *</Label>
            <Select value={form.productId} onValueChange={(v) => set("productId", v)}>
              <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
              <SelectContent>{products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Máy</Label>
              <Select value={form.machineId} onValueChange={(v) => set("machineId", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  {machines.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} ({m.tonnage}T)</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Khuôn</Label>
              <Select value={form.moldId} onValueChange={(v) => set("moldId", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  {molds.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Ca</Label>
              <Select value={form.shift} onValueChange={(v) => set("shift", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  <SelectItem value="Ca 1">Ca 1 (6:00–14:00)</SelectItem>
                  <SelectItem value="Ca 2">Ca 2 (14:00–22:00)</SelectItem>
                  <SelectItem value="Ca 3">Ca 3 (22:00–6:00)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Bắt đầu KH</Label><Input type="date" value={form.plannedStart} onChange={(e) => set("plannedStart", e.target.value)} /></div>
            <div><Label>Kết thúc KH</Label><Input type="date" value={form.plannedEnd} onChange={(e) => set("plannedEnd", e.target.value)} /></div>
          </div>
          <div><Label>Customer PO</Label><Input value={form.customerPo} onChange={(e) => set("customerPo", e.target.value)} /></div>
          <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
          <Button onClick={handleSave} disabled={createMut.isPending}>Tạo lệnh</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Tab: Thông tin lệnh ─────────────────────────────────────────────────────
function TabThongTin({ order, products, machines, molds, workers, onUpdated, onDeleted }: {
  order: ProductionOrder; products: any[]; machines: any[]; molds: any[]; workers: any[];
  onUpdated: () => void; onDeleted: () => void;
}) {
  const qc = useQueryClient();
  const updateMut = useUpdateProductionOrder();
  const deleteMut = useDeleteProductionOrder();
  const releaseMut = useReleaseProductionOrder();

  const [editing, setEditing] = useState(false);
  const [approvedBy, setApprovedBy] = useState("");
  const [showRelease, setShowRelease] = useState(false);
  const [form, setForm] = useState({
    productId: String(order.productId),
    machineId: order.machineId ? String(order.machineId) : "",
    moldId: order.moldId ? String(order.moldId) : "",
    workerId: order.workerId ? String(order.workerId) : "",
    plannedQty: String(order.plannedQty),
    shift: order.shift ?? "",
    plannedStart: format(new Date(order.plannedStart), "yyyy-MM-dd"),
    plannedEnd: format(new Date(order.plannedEnd), "yyyy-MM-dd"),
    customerPo: order.customerPo ?? "",
    customerOrderNo: order.customerOrderNo ?? "",
    notes: order.notes ?? "",
  });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    await updateMut.mutateAsync({
      id: order.id,
      data: {
        code: order.code,
        productId: Number(form.productId),
        machineId: form.machineId ? Number(form.machineId) : null,
        moldId: form.moldId ? Number(form.moldId) : null,
        workerId: form.workerId ? Number(form.workerId) : null,
        plannedQty: Number(form.plannedQty),
        okQty: order.okQty, ngQty: order.ngQty,
        shift: form.shift || null,
        status: order.status,
        plannedStart: new Date(form.plannedStart).toISOString(),
        plannedEnd: new Date(form.plannedEnd).toISOString(),
        customerPo: form.customerPo || null,
        customerOrderNo: form.customerOrderNo || null,
        notes: form.notes || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    setEditing(false);
    onUpdated();
  };

  const setStatus = async (status: string) => {
    await updateMut.mutateAsync({
      id: order.id,
      data: {
        code: order.code,
        productId: order.productId,
        machineId: order.machineId ?? null,
        moldId: order.moldId ?? null,
        workerId: order.workerId ?? null,
        plannedQty: order.plannedQty,
        okQty: order.okQty, ngQty: order.ngQty,
        shift: order.shift ?? null,
        status,
        plannedStart: new Date(order.plannedStart).toISOString(),
        plannedEnd: new Date(order.plannedEnd).toISOString(),
        notes: order.notes ?? null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    onUpdated();
  };

  const handleRelease = async () => {
    if (!approvedBy) return;
    await releaseMut.mutateAsync({ id: order.id, data: { approvedBy } as any });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    setShowRelease(false);
    onUpdated();
  };

  const handleDelete = async () => {
    if (!confirm(`Xóa lệnh ${order.code}?`)) return;
    await deleteMut.mutateAsync({ id: order.id });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    onDeleted();
  };

  const s = STATUS_MAP[order.status] ?? { label: order.status, variant: "secondary" as const };
  const product = products.find((p) => p.id === order.productId);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant={s.variant}>{s.label}</Badge>
          {order.status === "draft" && (
            <>
              <Button size="sm" variant="outline" onClick={() => setShowRelease(true)}>
                <Send className="h-3 w-3 mr-1" /> Phát hành
              </Button>
            </>
          )}
          {order.status === "released" && (
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setStatus("running")}>
              <Play className="h-3 w-3 mr-1" /> Bắt đầu sản xuất
            </Button>
          )}
          {order.status === "running" && (
            <>
              <Button size="sm" variant="outline" onClick={() => setStatus("paused")}>
                <Pause className="h-3 w-3 mr-1" /> Tạm dừng
              </Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setStatus("completed")}>
                <CheckCircle2 className="h-3 w-3 mr-1" /> Hoàn thành
              </Button>
            </>
          )}
          {order.status === "paused" && (
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setStatus("running")}>
              <Play className="h-3 w-3 mr-1" /> Tiếp tục
            </Button>
          )}
          {(order.status === "draft" || order.status === "released") && (
            <Button size="sm" variant="destructive" onClick={() => setStatus("cancelled")}>
              <Square className="h-3 w-3 mr-1" /> Hủy lệnh
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {order.status === "draft" && !editing && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Chỉnh sửa</Button>
          )}
          {editing && (
            <>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)}>Bỏ qua</Button>
              <Button size="sm" onClick={handleSave} disabled={updateMut.isPending}>Lưu</Button>
            </>
          )}
          {(order.status === "draft" || order.status === "cancelled") && (
            <Button size="sm" variant="ghost" className="text-destructive" onClick={handleDelete}>
              <Trash2 className="h-3 w-3 mr-1" /> Xóa
            </Button>
          )}
        </div>
      </div>

      {showRelease && (
        <div className="border rounded-md p-3 bg-amber-50 dark:bg-amber-950/30 space-y-2">
          <p className="text-sm font-medium">Người phê duyệt phát hành lệnh:</p>
          <div className="flex gap-2">
            <Input value={approvedBy} onChange={(e) => setApprovedBy(e.target.value)} placeholder="Tên người duyệt..." className="flex-1" />
            <Button size="sm" onClick={handleRelease} disabled={releaseMut.isPending}>Xác nhận</Button>
            <Button size="sm" variant="outline" onClick={() => setShowRelease(false)}>Hủy</Button>
          </div>
          <p className="text-xs text-muted-foreground">Sau khi phát hành, BOM và CT sẽ được khóa. Không thể chỉnh sửa thông tin lệnh.</p>
        </div>
      )}

      {editing ? (
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Mã LSX</Label><Input value={order.code} disabled /></div>
            <div><Label>SL kế hoạch</Label><Input type="number" value={form.plannedQty} onChange={(e) => set("plannedQty", e.target.value)} /></div>
          </div>
          <div><Label>Sản phẩm</Label>
            <Select value={form.productId} onValueChange={(v) => set("productId", v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>Máy</Label>
              <Select value={form.machineId} onValueChange={(v) => set("machineId", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  {machines.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} ({m.tonnage}T)</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Khuôn</Label>
              <Select value={form.moldId} onValueChange={(v) => set("moldId", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  {molds.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Ca</Label>
              <Select value={form.shift} onValueChange={(v) => set("shift", v === "__none__" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="-" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">-</SelectItem>
                  <SelectItem value="Ca 1">Ca 1</SelectItem>
                  <SelectItem value="Ca 2">Ca 2</SelectItem>
                  <SelectItem value="Ca 3">Ca 3</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Bắt đầu KH</Label><Input type="date" value={form.plannedStart} onChange={(e) => set("plannedStart", e.target.value)} /></div>
            <div><Label>Kết thúc KH</Label><Input type="date" value={form.plannedEnd} onChange={(e) => set("plannedEnd", e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Customer PO</Label><Input value={form.customerPo} onChange={(e) => set("customerPo", e.target.value)} /></div>
            <div><Label>Mã đơn hàng KH</Label><Input value={form.customerOrderNo} onChange={(e) => set("customerOrderNo", e.target.value)} /></div>
          </div>
          <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} /></div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <div><span className="text-muted-foreground">Mã LSX:</span> <span className="font-mono font-semibold ml-1">{order.code}</span></div>
          <div><span className="text-muted-foreground">Sản phẩm:</span> <span className="ml-1">{order.productSku} — {order.productName}</span></div>
          <div><span className="text-muted-foreground">Máy:</span> <span className="ml-1 font-mono">{order.machineCode ?? "—"}</span></div>
          <div><span className="text-muted-foreground">Ca:</span> <span className="ml-1">{order.shift ?? "—"}</span></div>
          <div><span className="text-muted-foreground">SL kế hoạch:</span> <span className="ml-1 font-semibold">{fmtNum(order.plannedQty)}</span></div>
          <div><span className="text-muted-foreground">Customer PO:</span> <span className="ml-1">{order.customerPo ?? "—"}</span></div>
          <div><span className="text-muted-foreground">Bắt đầu KH:</span> <span className="ml-1">{fmtDate(order.plannedStart)}</span></div>
          <div><span className="text-muted-foreground">Kết thúc KH:</span> <span className="ml-1">{fmtDate(order.plannedEnd)}</span></div>
          {order.approvedBy && (
            <>
              <div><span className="text-muted-foreground">Người duyệt:</span> <span className="ml-1">{order.approvedBy}</span></div>
              <div><span className="text-muted-foreground">Ngày duyệt:</span> <span className="ml-1">{fmtDate(order.approvedAt)}</span></div>
            </>
          )}
          {order.notes && <div className="col-span-2"><span className="text-muted-foreground">Ghi chú:</span> <span className="ml-1">{order.notes}</span></div>}
          {product && <div className="col-span-2 mt-1 text-xs text-muted-foreground">Mã NB: {order.internalProductCode ?? product?.sku} | Mã KH: {order.customerProductCode ?? "—"}</div>}
        </div>
      )}
    </div>
  );
}

// ─── Tab: BOM đã khóa ────────────────────────────────────────────────────────
function TabBomLocked({ order }: { order: ProductionOrder }) {
  const bom = order.bomSnapshot ?? [];
  if (bom.length === 0)
    return <p className="text-sm text-muted-foreground py-4 text-center">BOM chưa được khóa. Phát hành lệnh để khóa BOM từ sản phẩm.</p>;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Mã NVL</TableHead>
          <TableHead>Tên NVL</TableHead>
          <TableHead className="text-right">Định mức (kg/sp)</TableHead>
          <TableHead className="text-right">Tỷ lệ phế (%)</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bom.map((b: any, i: number) => (
          <TableRow key={i}>
            <TableCell className="font-mono">{b.materialCode}</TableCell>
            <TableCell>{b.materialName}</TableCell>
            <TableCell className="text-right">{b.quantity}</TableCell>
            <TableCell className="text-right">{b.scrapRate}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// ─── Tab: CT đã khóa ─────────────────────────────────────────────────────────
function TabCtLocked({ order }: { order: ProductionOrder }) {
  return (
    <div className="space-y-4 py-2 text-sm">
      {order.cycleTimeSnapshot != null ? (
        <div className="border rounded-md p-4 bg-muted/30">
          <p className="text-muted-foreground mb-1">Cycle Time chuẩn đã khóa</p>
          <p className="text-2xl font-bold">{order.cycleTimeSnapshot} <span className="text-base font-normal text-muted-foreground">giây/shot</span></p>
        </div>
      ) : (
        <p className="text-muted-foreground py-4 text-center">CT chưa được khóa. Phát hành lệnh để khóa cycle time từ sản phẩm.</p>
      )}
    </div>
  );
}

// ─── Tab: Trộn liệu ──────────────────────────────────────────────────────────
function TabTronLieu({ order }: { order: ProductionOrder }) {
  const qc = useQueryClient();
  const { data: list } = useListMixingInstructions({ productionOrderId: order.id });
  const createMut = useCreateMixingInstruction();
  const deleteMut = useDeleteMixingInstruction();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    mixingInstructionNo: `TL-${order.code}-001`,
    virginMaterialCode: "", virginMaterialKg: "",
    recycledMaterialCode: "", recycledMaterialKg: "",
    colorMasterbatchCode: "", colorMasterbatchKg: "",
    additiveKg: "", allowedRecyclePercent: "0", notes: "",
  });
  const setF = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const totalKg = [form.virginMaterialKg, form.recycledMaterialKg, form.colorMasterbatchKg, form.additiveKg]
    .map(Number).reduce((a, b) => a + (b || 0), 0);

  const handleCreate = async () => {
    await createMut.mutateAsync({
      data: {
        mixingInstructionNo: form.mixingInstructionNo,
        productionOrderId: order.id,
        productionOrderNo: order.code,
        productionInstructionNo: "",
        plannedQty: order.plannedQty,
        virginMaterialCode: form.virginMaterialCode || null,
        virginMaterialKg: Number(form.virginMaterialKg) || 0,
        recycledMaterialCode: form.recycledMaterialCode || null,
        recycledMaterialKg: Number(form.recycledMaterialKg) || 0,
        colorMasterbatchCode: form.colorMasterbatchCode || null,
        colorMasterbatchKg: Number(form.colorMasterbatchKg) || 0,
        additiveKg: Number(form.additiveKg) || 0,
        requiredTotalMaterialKg: totalKg,
        allowedRecyclePercent: Number(form.allowedRecyclePercent) || 0,
        actualRecyclePercent: 0,
        status: "draft",
        notes: form.notes || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListMixingInstructionsQueryKey({ productionOrderId: order.id }) });
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{list?.length ?? 0} chỉ thị trộn liệu</p>
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3 w-3 mr-1" /> Thêm chỉ thị trộn</Button>
      </div>
      {list && list.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã chỉ thị</TableHead>
              <TableHead>NVL nguyên</TableHead>
              <TableHead>NVL tái chế</TableHead>
              <TableHead>Màu</TableHead>
              <TableHead className="text-right">Tổng (kg)</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Xóa</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-xs">{m.mixingInstructionNo}</TableCell>
                <TableCell>{m.virginMaterialCode ?? "—"} {m.virginMaterialKg ? `(${m.virginMaterialKg}kg)` : ""}</TableCell>
                <TableCell>{m.recycledMaterialCode ?? "—"} {m.recycledMaterialKg ? `(${m.recycledMaterialKg}kg)` : ""}</TableCell>
                <TableCell>{m.colorMasterbatchCode ?? "—"}</TableCell>
                <TableCell className="text-right font-semibold">{m.requiredTotalMaterialKg}</TableCell>
                <TableCell><Badge variant="outline">{MIXING_STATUS[m.status] ?? m.status}</Badge></TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                    onClick={async () => { if (confirm("Xóa?")) { await deleteMut.mutateAsync({ id: m.id }); await qc.invalidateQueries({ queryKey: getListMixingInstructionsQueryKey({ productionOrderId: order.id }) }); } }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-8 text-muted-foreground text-sm">Chưa có chỉ thị trộn liệu</div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Chỉ thị trộn liệu mới</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label>Mã chỉ thị</Label><Input value={form.mixingInstructionNo} onChange={(e) => setF("mixingInstructionNo", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã NVL nguyên</Label><Input value={form.virginMaterialCode} onChange={(e) => setF("virginMaterialCode", e.target.value)} /></div>
              <div><Label>Khối lượng (kg)</Label><Input type="number" value={form.virginMaterialKg} onChange={(e) => setF("virginMaterialKg", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã NVL tái chế</Label><Input value={form.recycledMaterialCode} onChange={(e) => setF("recycledMaterialCode", e.target.value)} /></div>
              <div><Label>Khối lượng (kg)</Label><Input type="number" value={form.recycledMaterialKg} onChange={(e) => setF("recycledMaterialKg", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã masterbatch màu</Label><Input value={form.colorMasterbatchCode} onChange={(e) => setF("colorMasterbatchCode", e.target.value)} /></div>
              <div><Label>Phụ gia (kg)</Label><Input type="number" value={form.additiveKg} onChange={(e) => setF("additiveKg", e.target.value)} /></div>
            </div>
            <div><Label>Tổng NVL (kg)</Label><Input value={totalKg.toFixed(2)} disabled /></div>
            <div><Label>% Tái chế cho phép</Label><Input type="number" value={form.allowedRecyclePercent} onChange={(e) => setF("allowedRecyclePercent", e.target.value)} /></div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleCreate} disabled={createMut.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Tab: Cấp liệu ───────────────────────────────────────────────────────────
function TabCapLieu({ order }: { order: ProductionOrder }) {
  const qc = useQueryClient();
  const { data: list } = useListMaterialFeedings({ productionOrderId: order.id });
  const createMut = useCreateMaterialFeeding();
  const deleteMut = useDeleteMaterialFeeding();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    feedingNo: `CL-${order.code}-001`,
    materialCode: "", materialLotNo: "",
    quantityIssued: "", issuedBy: "", notes: "",
  });
  const setF = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreate = async () => {
    await createMut.mutateAsync({
      data: {
        feedingNo: form.feedingNo,
        productionOrderId: order.id,
        productionOrderNo: order.code,
        materialCode: form.materialCode,
        materialLotNo: form.materialLotNo || null,
        quantityIssued: Number(form.quantityIssued) || 0,
        issuedBy: form.issuedBy || null,
        issuedAt: new Date().toISOString(),
        status: "issued",
        notes: form.notes || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListMaterialFeedingsQueryKey({ productionOrderId: order.id }) });
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{list?.length ?? 0} phiếu cấp liệu</p>
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3 w-3 mr-1" /> Cấp liệu</Button>
      </div>
      {list && list.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Phiếu CL</TableHead>
              <TableHead>Mã NVL</TableHead>
              <TableHead>LOT No</TableHead>
              <TableHead className="text-right">Số lượng cấp</TableHead>
              <TableHead>Người cấp</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Xóa</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((f) => (
              <TableRow key={f.id}>
                <TableCell className="font-mono text-xs">{f.feedingNo}</TableCell>
                <TableCell className="font-mono">{f.materialCode}</TableCell>
                <TableCell className="font-mono text-xs">{f.materialLotNo ?? "—"}</TableCell>
                <TableCell className="text-right font-semibold">{f.quantityIssued} kg</TableCell>
                <TableCell>{f.issuedBy ?? "—"}</TableCell>
                <TableCell><Badge variant="outline">{FEEDING_STATUS[f.status] ?? f.status}</Badge></TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive"
                    onClick={async () => { if (confirm("Xóa?")) { await deleteMut.mutateAsync({ id: f.id }); await qc.invalidateQueries({ queryKey: getListMaterialFeedingsQueryKey({ productionOrderId: order.id }) }); } }}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="text-center py-8 text-muted-foreground text-sm">Chưa có phiếu cấp liệu</div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Phiếu cấp liệu mới</DialogTitle></DialogHeader>
          <div className="grid gap-3">
            <div><Label>Số phiếu cấp liệu</Label><Input value={form.feedingNo} onChange={(e) => setF("feedingNo", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã NVL *</Label><Input value={form.materialCode} onChange={(e) => setF("materialCode", e.target.value)} placeholder="PP-001" /></div>
              <div><Label>LOT No</Label><Input value={form.materialLotNo} onChange={(e) => setF("materialLotNo", e.target.value)} placeholder="LOT-2026-001" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Số lượng (kg) *</Label><Input type="number" value={form.quantityIssued} onChange={(e) => setF("quantityIssued", e.target.value)} /></div>
              <div><Label>Người cấp</Label><Input value={form.issuedBy} onChange={(e) => setF("issuedBy", e.target.value)} /></div>
            </div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleCreate} disabled={createMut.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Tab: Sản lượng OK/NG ────────────────────────────────────────────────────
function TabSanLuong({ order, onUpdated }: { order: ProductionOrder; onUpdated: () => void }) {
  const qc = useQueryClient();
  const updateMut = useUpdateProductionOrder();
  const [okQty, setOkQty] = useState(String(order.okQty));
  const [ngQty, setNgQty] = useState(String(order.ngQty));

  const handleSave = async () => {
    await updateMut.mutateAsync({
      id: order.id,
      data: {
        code: order.code,
        productId: order.productId,
        machineId: order.machineId ?? null,
        moldId: order.moldId ?? null,
        workerId: order.workerId ?? null,
        plannedQty: order.plannedQty,
        okQty: Number(okQty),
        ngQty: Number(ngQty),
        shift: order.shift ?? null,
        status: order.status,
        plannedStart: new Date(order.plannedStart).toISOString(),
        plannedEnd: new Date(order.plannedEnd).toISOString(),
        notes: order.notes ?? null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
    onUpdated();
  };

  const pct = order.plannedQty > 0 ? Math.round((Number(okQty) / order.plannedQty) * 100) : 0;
  const ngPct = (Number(okQty) + Number(ngQty)) > 0
    ? Math.round((Number(ngQty) / (Number(okQty) + Number(ngQty))) * 100)
    : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="border rounded-md p-3 text-center">
          <p className="text-xs text-muted-foreground">SL kế hoạch</p>
          <p className="text-2xl font-bold">{fmtNum(order.plannedQty)}</p>
        </div>
        <div className="border rounded-md p-3 text-center bg-emerald-50 dark:bg-emerald-950/30">
          <p className="text-xs text-muted-foreground">OK</p>
          <p className="text-2xl font-bold text-emerald-600">{fmtNum(Number(okQty))}</p>
          <p className="text-xs text-muted-foreground">{pct}%</p>
        </div>
        <div className="border rounded-md p-3 text-center bg-red-50 dark:bg-red-950/30">
          <p className="text-xs text-muted-foreground">NG</p>
          <p className="text-2xl font-bold text-destructive">{fmtNum(Number(ngQty))}</p>
          <p className="text-xs text-muted-foreground">Tỷ lệ NG: {ngPct}%</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>Cập nhật SL OK</Label><Input type="number" value={okQty} onChange={(e) => setOkQty(e.target.value)} /></div>
        <div><Label>Cập nhật SL NG</Label><Input type="number" value={ngQty} onChange={(e) => setNgQty(e.target.value)} /></div>
      </div>
      <Button size="sm" onClick={handleSave} disabled={updateMut.isPending}>Cập nhật sản lượng</Button>
    </div>
  );
}

// ─── Tab: Lịch sử ────────────────────────────────────────────────────────────
function TabLichSu({ order }: { order: ProductionOrder }) {
  const events = [
    { at: order.createdAt, label: "Lệnh được tạo", by: "" },
    ...(order.approvedAt ? [{ at: order.approvedAt, label: "Phát hành lệnh", by: order.approvedBy ?? "" }] : []),
  ];
  return (
    <div className="space-y-2 py-2">
      {events.map((e, i) => (
        <div key={i} className="flex gap-3 items-start text-sm">
          <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
          <div>
            <p className="font-medium">{e.label}</p>
            <p className="text-xs text-muted-foreground">{fmtDate(e.at)}{e.by && ` — ${e.by}`}</p>
          </div>
        </div>
      ))}
      <div className="flex gap-3 items-start text-sm">
        <div className="w-2 h-2 rounded-full bg-muted mt-1.5 shrink-0" />
        <div>
          <p className="font-medium text-muted-foreground">Trạng thái hiện tại: {STATUS_MAP[order.status]?.label ?? order.status}</p>
        </div>
      </div>
    </div>
  );
}

// ─── Detail Sheet ────────────────────────────────────────────────────────────
function OrderDetailSheet({ order, products, machines, molds, workers, onClose, onUpdated }: {
  order: ProductionOrder | null;
  products: any[]; machines: any[]; molds: any[]; workers: any[];
  onClose: () => void; onUpdated: () => void;
}) {
  const [activeTab, setActiveTab] = useState("info");
  const [currentOrder, setCurrentOrder] = useState(order);

  if (!order) return null;

  return (
    <Sheet open={!!order} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent className="min-w-[680px] sm:max-w-3xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <span className="font-mono">{order.code}</span>
            <Badge variant={STATUS_MAP[order.status]?.variant ?? "secondary"}>{STATUS_MAP[order.status]?.label ?? order.status}</Badge>
          </SheetTitle>
        </SheetHeader>
        <div className="mt-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="flex-wrap h-auto gap-1 mb-4">
              <TabsTrigger value="info" className="text-xs">Thông tin</TabsTrigger>
              <TabsTrigger value="bom" className="text-xs">BOM khóa</TabsTrigger>
              <TabsTrigger value="ct" className="text-xs">CT khóa</TabsTrigger>
              <TabsTrigger value="mixing" className="text-xs"><FlaskConical className="h-3 w-3 mr-1" />Trộn liệu</TabsTrigger>
              <TabsTrigger value="feeding" className="text-xs"><Layers className="h-3 w-3 mr-1" />Cấp liệu</TabsTrigger>
              <TabsTrigger value="qty" className="text-xs"><BarChart2 className="h-3 w-3 mr-1" />OK/NG</TabsTrigger>
              <TabsTrigger value="qc" className="text-xs"><ShieldCheck className="h-3 w-3 mr-1" />QC line</TabsTrigger>
              <TabsTrigger value="downtime" className="text-xs"><AlertTriangle className="h-3 w-3 mr-1" />Dừng máy</TabsTrigger>
              <TabsTrigger value="history" className="text-xs"><History className="h-3 w-3 mr-1" />Lịch sử</TabsTrigger>
            </TabsList>

            <TabsContent value="info">
              <TabThongTin
                order={order}
                products={products} machines={machines} molds={molds} workers={workers}
                onUpdated={onUpdated}
                onDeleted={onClose}
              />
            </TabsContent>

            <TabsContent value="bom">
              <TabBomLocked order={order} />
            </TabsContent>

            <TabsContent value="ct">
              <TabCtLocked order={order} />
            </TabsContent>

            <TabsContent value="mixing">
              <TabTronLieu order={order} />
            </TabsContent>

            <TabsContent value="feeding">
              <TabCapLieu order={order} />
            </TabsContent>

            <TabsContent value="qty">
              <TabSanLuong order={order} onUpdated={onUpdated} />
            </TabsContent>

            <TabsContent value="qc">
              <div className="py-4 space-y-3 text-sm">
                <p className="text-muted-foreground">Kiểm tra QC định kỳ 2h/lần cho lệnh sản xuất này.</p>
                <a href="/qc-inspection" className="inline-flex items-center gap-1 text-primary hover:underline">
                  Đến trang QC Kiểm tra 2h/lần <ChevronRight className="h-3 w-3" />
                </a>
              </div>
            </TabsContent>

            <TabsContent value="downtime">
              <div className="py-4 space-y-3 text-sm">
                <p className="text-muted-foreground">Ghi nhận sự cố dừng máy trong quá trình sản xuất lệnh này.</p>
                <a href="/downtime" className="inline-flex items-center gap-1 text-primary hover:underline">
                  Đến trang Dừng máy & sự cố <ChevronRight className="h-3 w-3" />
                </a>
              </div>
            </TabsContent>

            <TabsContent value="history">
              <TabLichSu order={order} />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────
export function ProductionOrders() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const params = statusFilter !== "all" ? { status: statusFilter as any } : undefined;
  const { data: orders, isLoading } = useListProductionOrders(params);
  const { data: products = [] } = useListProducts();
  const { data: machines = [] } = useListMachines();
  const { data: molds = [] } = useListMolds();
  const { data: workers = [] } = useListWorkers();

  const [selected, setSelected] = useState<ProductionOrder | null>(null);

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Lệnh sản xuất</h2>
        <div className="flex gap-2 flex-wrap items-center">
          <Button variant="outline" size="sm" onClick={() => { window.location.href = `${BASE}/api/production-orders/export`; }}>
            <Download className="mr-2 h-4 w-4" /> Xuất Excel
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="draft">Nháp</SelectItem>
              <SelectItem value="released">Đã phát hành</SelectItem>
              <SelectItem value="running">Đang chạy</SelectItem>
              <SelectItem value="paused">Tạm dừng</SelectItem>
              <SelectItem value="completed">Hoàn thành</SelectItem>
              <SelectItem value="cancelled">Đã hủy</SelectItem>
            </SelectContent>
          </Select>
          <CreateOrderDialog
            products={products} machines={machines} molds={molds} workers={workers}
            onCreated={() => qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() })}
          />
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Danh sách lệnh sản xuất ({orders?.length ?? 0})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã LSX</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Máy</TableHead>
                <TableHead>Ca</TableHead>
                <TableHead className="text-right">KH</TableHead>
                <TableHead className="text-right">OK / NG</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Thời gian KH</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.map((o) => {
                const s = STATUS_MAP[o.status] ?? { label: o.status, variant: "secondary" as const };
                return (
                  <TableRow
                    key={o.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setSelected(o)}
                  >
                    <TableCell className="font-mono text-sm">{o.code}</TableCell>
                    <TableCell className="max-w-[180px] truncate">{o.productSku} — {o.productName}</TableCell>
                    <TableCell className="font-mono text-xs">{o.machineCode ?? "—"}</TableCell>
                    <TableCell className="text-xs">{o.shift ?? "—"}</TableCell>
                    <TableCell className="text-right">{fmtNum(o.plannedQty)}</TableCell>
                    <TableCell className="text-right">
                      <span className="text-emerald-600 font-semibold">{fmtNum(o.okQty)}</span>
                      {" / "}
                      <span className="text-destructive">{fmtNum(o.ngQty)}</span>
                    </TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {fmtDate(o.plannedStart)} → {fmtDate(o.plannedEnd)}
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!orders || orders.length === 0) && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Không có lệnh sản xuất
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <OrderDetailSheet
        order={selected}
        products={products} machines={machines} molds={molds} workers={workers}
        onClose={() => setSelected(null)}
        onUpdated={() => qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() })}
      />
    </div>
  );
}
