import { useState } from "react";
import {
  useListProductionInstructions,
  useCreateProductionInstruction,
  useUpdateProductionInstruction,
  useDeleteProductionInstruction,
  useReleaseProductionInstruction,
  useListMachines,
  useListMolds,
  useListProducts,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { PlusCircle, CheckCircle, Trash2, Edit2, AlertTriangle, ClipboardList } from "lucide-react";
import type { ProductionInstruction } from "@workspace/api-client-react";

const STATUS_META: Record<string, { label: string; variant: "default"|"secondary"|"destructive"|"outline" }> = {
  draft:     { label: "Nháp",        variant: "secondary" },
  released:  { label: "Đã phát lệnh", variant: "default" },
  running:   { label: "Đang chạy",    variant: "default" },
  completed: { label: "Hoàn thành",   variant: "outline" },
  cancelled: { label: "Đã huỷ",       variant: "destructive" },
};

const NONE = "__none__";

const emptyForm = {
  instructionNo: "",
  productionOrderNo: "",
  customerOrderNo: "",
  productId: null as number | null,
  internalProductCode: "",
  customerProductCode: "",
  productName: "",
  machineId: null as number | null,
  moldId: null as number | null,
  standardCycleTime: null as number | null,
  plannedQty: 0,
  plannedStartDate: "",
  plannedEndDate: "",
  shift: "",
  operator: "",
  materialType: "self_material" as string,
  status: "draft" as string,
  notes: "",
};

export function ProductionInstruction() {
  const { toast } = useToast();
  const { data: instructions = [], refetch } = useListProductionInstructions({});
  const { data: machines = [] } = useListMachines({});
  const { data: molds = [] } = useListMolds({});
  const { data: products = [] } = useListProducts({});

  const createMutation = useCreateProductionInstruction();
  const updateMutation = useUpdateProductionInstruction();
  const deleteMutation = useDeleteProductionInstruction();
  const releaseMutation = useReleaseProductionInstruction();

  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [releaseId, setReleaseId] = useState<number | null>(null);
  const [releaseBy, setReleaseBy] = useState("admin");
  const [filterStatus, setFilterStatus] = useState("__all__");

  const setF = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  function openNew() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
    setForm({ ...emptyForm, instructionNo: `PI-${dateStr}-${Math.floor(Math.random()*900)+100}` });
    setEditId(null);
    setDialogOpen(true);
  }

  function openEdit(pi: ProductionInstruction) {
    setForm({
      instructionNo: pi.instructionNo,
      productionOrderNo: pi.productionOrderNo ?? "",
      customerOrderNo: pi.customerOrderNo ?? "",
      productId: pi.productId ?? null,
      internalProductCode: pi.internalProductCode ?? "",
      customerProductCode: pi.customerProductCode ?? "",
      productName: pi.productName,
      machineId: pi.machineId ?? null,
      moldId: pi.moldId ?? null,
      standardCycleTime: pi.standardCycleTime ?? null,
      plannedQty: pi.plannedQty,
      plannedStartDate: pi.plannedStartDate ? pi.plannedStartDate.slice(0, 10) : "",
      plannedEndDate: pi.plannedEndDate ? pi.plannedEndDate.slice(0, 10) : "",
      shift: pi.shift ?? "",
      operator: pi.operator ?? "",
      materialType: pi.materialType,
      status: pi.status,
      notes: pi.notes ?? "",
    });
    setEditId(pi.id);
    setDialogOpen(true);
  }

  async function handleSave() {
    const payload = {
      instructionNo: form.instructionNo,
      productionOrderNo: form.productionOrderNo || null,
      customerOrderNo: form.customerOrderNo || null,
      productId: form.productId,
      internalProductCode: form.internalProductCode || null,
      customerProductCode: form.customerProductCode || null,
      productName: form.productName,
      machineId: form.machineId,
      moldId: form.moldId,
      standardCycleTime: form.standardCycleTime,
      plannedQty: Number(form.plannedQty),
      plannedStartDate: form.plannedStartDate ? new Date(form.plannedStartDate).toISOString() : null,
      plannedEndDate: form.plannedEndDate ? new Date(form.plannedEndDate).toISOString() : null,
      shift: form.shift || null,
      operator: form.operator || null,
      materialType: form.materialType,
      status: form.status,
      notes: form.notes || null,
    };
    try {
      if (editId) {
        await updateMutation.mutateAsync({ id: editId, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      toast({ title: editId ? "Đã cập nhật" : "Đã tạo chỉ thị sản xuất" });
      setDialogOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi", description: "Không thể lưu", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteMutation.mutateAsync({ id: deleteId });
    toast({ title: "Đã xoá" });
    setDeleteId(null);
    refetch();
  }

  async function handleRelease() {
    if (!releaseId) return;
    try {
      await releaseMutation.mutateAsync({ id: releaseId, data: { approvedBy: releaseBy } });
      toast({ title: "Đã phát lệnh sản xuất" });
      setReleaseId(null);
      refetch();
    } catch {
      toast({ title: "Lỗi", description: "Không thể phát lệnh", variant: "destructive" });
    }
  }

  const filtered = filterStatus === "__all__" ? instructions : instructions.filter((i) => i.status === filterStatus);

  const counts = {
    draft: instructions.filter((i) => i.status === "draft").length,
    released: instructions.filter((i) => i.status === "released").length,
    running: instructions.filter((i) => i.status === "running").length,
    completed: instructions.filter((i) => i.status === "completed").length,
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-6 w-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Chỉ thị sản xuất</h1>
        </div>
        <Button onClick={openNew}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Tạo chỉ thị
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {Object.entries(counts).map(([status, count]) => (
          <Card key={status} className="cursor-pointer hover:shadow-md" onClick={() => setFilterStatus(status)}>
            <CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">{STATUS_META[status]?.label ?? status}</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{count}</p></CardContent>
          </Card>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Label>Lọc trạng thái:</Label>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả</SelectItem>
            {Object.entries(STATUS_META).map(([s, m]) => <SelectItem key={s} value={s}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="text-sm text-muted-foreground ml-2">{filtered.length} bản ghi</span>
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Số chỉ thị</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead>Số lượng</TableHead>
              <TableHead>Loại liệu</TableHead>
              <TableHead>Ca</TableHead>
              <TableHead>Người vận hành</TableHead>
              <TableHead>Ngày bắt đầu</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">Chưa có chỉ thị sản xuất</TableCell></TableRow>
            )}
            {filtered.map((pi) => {
              const meta = STATUS_META[pi.status] ?? { label: pi.status, variant: "secondary" as const };
              return (
                <TableRow key={pi.id} className={pi.status === "cancelled" ? "opacity-50" : ""}>
                  <TableCell className="font-mono text-sm">{pi.instructionNo}</TableCell>
                  <TableCell>
                    <div className="font-medium">{pi.productName}</div>
                    {pi.internalProductCode && <div className="text-xs text-muted-foreground">{pi.internalProductCode}</div>}
                  </TableCell>
                  <TableCell>{pi.plannedQty.toLocaleString()}</TableCell>
                  <TableCell>{pi.materialType === "customer_material" ? "Liệu KH" : "Liệu tự mua"}</TableCell>
                  <TableCell>{pi.shift ?? "—"}</TableCell>
                  <TableCell>{pi.operator ?? "—"}</TableCell>
                  <TableCell>{pi.plannedStartDate ? pi.plannedStartDate.slice(0, 10) : "—"}</TableCell>
                  <TableCell><Badge variant={meta.variant}>{meta.label}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {pi.status === "draft" && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => openEdit(pi)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" onClick={() => { setReleaseId(pi.id); setReleaseBy("admin"); }}>
                            <CheckCircle className="h-3.5 w-3.5 mr-1" />Phát lệnh
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleteId(pi.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
                      {pi.status === "released" && (
                        <Button size="sm" variant="outline" onClick={() => openEdit(pi)}>
                          <Edit2 className="h-3.5 w-3.5 mr-1" />Xem
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* BOM Snapshot warning */}
      <div className="text-xs text-muted-foreground flex items-center gap-1">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
        Khi phát lệnh, hệ thống tự động khóa phiên bản BOM — thay đổi BOM sau đó không ảnh hưởng lệnh đã phát.
      </div>

      {/* FORM DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Sửa chỉ thị sản xuất" : "Tạo chỉ thị sản xuất"}</DialogTitle>
            <DialogDescription>Điền đầy đủ thông tin. BOM sẽ được khóa khi phát lệnh.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="space-y-1">
              <Label>Số chỉ thị <span className="text-red-500">*</span></Label>
              <Input value={form.instructionNo} onChange={(e) => setF("instructionNo", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Số lệnh sản xuất</Label>
              <Input value={form.productionOrderNo} onChange={(e) => setF("productionOrderNo", e.target.value)} placeholder="VD: PO-001" />
            </div>
            <div className="space-y-1">
              <Label>Đơn hàng khách</Label>
              <Input value={form.customerOrderNo} onChange={(e) => setF("customerOrderNo", e.target.value)} placeholder="VD: CO-001" />
            </div>
            <div className="space-y-1">
              <Label>Sản phẩm</Label>
              <Select value={form.productId ? String(form.productId) : NONE} onValueChange={(v) => {
                if (v === NONE) { setF("productId", null); return; }
                const prod = products.find((p) => p.id === Number(v));
                if (prod) {
                  setF("productId", prod.id);
                  setF("productName", prod.name);
                  setF("internalProductCode", prod.sku);
                }
              }}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Không chọn —</SelectItem>
                  {products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name} ({p.sku})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Tên sản phẩm <span className="text-red-500">*</span></Label>
              <Input value={form.productName} onChange={(e) => setF("productName", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Mã SP nội bộ</Label>
              <Input value={form.internalProductCode} onChange={(e) => setF("internalProductCode", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Máy</Label>
              <Select value={form.machineId ? String(form.machineId) : NONE} onValueChange={(v) => setF("machineId", v === NONE ? null : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Chọn máy" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Không chọn —</SelectItem>
                  {machines.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Khuôn</Label>
              <Select value={form.moldId ? String(form.moldId) : NONE} onValueChange={(v) => setF("moldId", v === NONE ? null : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Chọn khuôn" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Không chọn —</SelectItem>
                  {molds.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>CT chuẩn (giây)</Label>
              <Input type="number" value={form.standardCycleTime ?? ""} onChange={(e) => setF("standardCycleTime", e.target.value ? Number(e.target.value) : null)} />
            </div>
            <div className="space-y-1">
              <Label>Số lượng kế hoạch <span className="text-red-500">*</span></Label>
              <Input type="number" value={form.plannedQty} onChange={(e) => setF("plannedQty", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Ngày bắt đầu</Label>
              <Input type="date" value={form.plannedStartDate} onChange={(e) => setF("plannedStartDate", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Ngày kết thúc</Label>
              <Input type="date" value={form.plannedEndDate} onChange={(e) => setF("plannedEndDate", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Ca sản xuất</Label>
              <Select value={form.shift || NONE} onValueChange={(v) => setF("shift", v === NONE ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="Chọn ca" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Tất cả ca —</SelectItem>
                  <SelectItem value="Ca 1">Ca 1 (6h-14h)</SelectItem>
                  <SelectItem value="Ca 2">Ca 2 (14h-22h)</SelectItem>
                  <SelectItem value="Ca 3">Ca 3 (22h-6h)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Loại liệu</Label>
              <Select value={form.materialType} onValueChange={(v) => setF("materialType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="self_material">Liệu tự mua</SelectItem>
                  <SelectItem value="customer_material">Liệu khách hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Người vận hành</Label>
              <Input value={form.operator} onChange={(e) => setF("operator", e.target.value)} placeholder="Họ tên" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Ghi chú</Label>
              <Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* RELEASE DIALOG */}
      <Dialog open={!!releaseId} onOpenChange={() => setReleaseId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Phát lệnh sản xuất</DialogTitle>
            <DialogDescription>Khi phát lệnh, BOM sẽ bị khóa. Không thể sửa chỉ thị sau khi phát.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Người phê duyệt</Label>
            <Input value={releaseBy} onChange={(e) => setReleaseBy(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReleaseId(null)}>Huỷ</Button>
            <Button onClick={handleRelease} disabled={releaseMutation.isPending}>Xác nhận phát lệnh</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE CONFIRM */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
            <AlertDialogDescription>Xoá chỉ thị sản xuất này? Hành động không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
