import { useState } from "react";
import {
  useListScrapMaterials,
  useCreateScrapMaterial,
  useUpdateScrapMaterial,
  useDeleteScrapMaterial,
  useListMachines,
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
import { PlusCircle, Edit2, Trash2, Package } from "lucide-react";
import type { ScrapMaterial } from "@workspace/api-client-react";

const SOURCE_TYPE_META: Record<string, { label: string; variant: "default"|"secondary"|"destructive"|"outline" }> = {
  runner:     { label: "Đuôi keo",     variant: "secondary" },
  ng_product: { label: "SP NG",         variant: "destructive" },
  scrap:      { label: "Phế liệu",      variant: "destructive" },
  regrind:    { label: "Liệu nghiền",   variant: "outline" },
};

const RECYCLE_STATUS_META: Record<string, { label: string; color: string }> = {
  waiting:  { label: "Chờ xử lý", color: "text-amber-600" },
  ground:   { label: "Đã nghiền", color: "text-blue-600" },
  mixed:    { label: "Đã trộn",   color: "text-purple-600" },
  used:     { label: "Đã dùng",   color: "text-green-600" },
  disposed: { label: "Đã huỷ",   color: "text-gray-400" },
};

const NONE = "__none__";

const emptyForm = {
  lotNo: "",
  sourceType: "runner",
  materialCode: "",
  color: "",
  weightKg: 0,
  productionOrderNo: "",
  machineId: null as number | null,
  reusable: true,
  recycleStatus: "waiting",
  notes: "",
};

export function ScrapMaterials() {
  const { toast } = useToast();
  const { data: scraps = [], refetch } = useListScrapMaterials({});
  const { data: machines = [] } = useListMachines({});

  const createMutation = useCreateScrapMaterial();
  const updateMutation = useUpdateScrapMaterial();
  const deleteMutation = useDeleteScrapMaterial();

  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState("__all__");
  const [filterSource, setFilterSource] = useState("__all__");

  const setF = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  function openNew() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
    setForm({ ...emptyForm, lotNo: `SCRAP-${dateStr}-${Math.floor(Math.random()*900)+100}` });
    setEditId(null);
    setDialogOpen(true);
  }

  function openEdit(s: ScrapMaterial) {
    setForm({
      lotNo: s.lotNo,
      sourceType: s.sourceType,
      materialCode: s.materialCode ?? "",
      color: s.color ?? "",
      weightKg: s.weightKg,
      productionOrderNo: s.productionOrderNo ?? "",
      machineId: s.machineId ?? null,
      reusable: s.reusable,
      recycleStatus: s.recycleStatus,
      notes: s.notes ?? "",
    });
    setEditId(s.id);
    setDialogOpen(true);
  }

  async function handleSave() {
    const payload = {
      lotNo: form.lotNo,
      sourceType: form.sourceType,
      materialCode: form.materialCode || null,
      color: form.color || null,
      weightKg: Number(form.weightKg),
      productionOrderNo: form.productionOrderNo || null,
      machineId: form.machineId,
      reusable: form.reusable,
      recycleStatus: form.recycleStatus,
      notes: form.notes || null,
    };
    try {
      if (editId) {
        await updateMutation.mutateAsync({ id: editId, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      toast({ title: editId ? "Đã cập nhật" : "Đã ghi nhận phế liệu" });
      setDialogOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi", description: "Không thể lưu", variant: "destructive" });
    }
  }

  const filtered = scraps.filter((s) => {
    if (filterStatus !== "__all__" && s.recycleStatus !== filterStatus) return false;
    if (filterSource !== "__all__" && s.sourceType !== filterSource) return false;
    return true;
  });

  const totalWaiting = scraps.filter(s => s.reusable && s.recycleStatus === "waiting").reduce((a, s) => a + s.weightKg, 0);
  const totalGround = scraps.filter(s => s.recycleStatus === "ground").reduce((a, s) => a + s.weightKg, 0);
  const totalUsed = scraps.filter(s => s.recycleStatus === "used").reduce((a, s) => a + s.weightKg, 0);
  const totalDisposed = scraps.filter(s => s.recycleStatus === "disposed").reduce((a, s) => a + s.weightKg, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="h-6 w-6 text-orange-600" />
          <h1 className="text-2xl font-bold">Quản lý Phế liệu & Tái chế</h1>
        </div>
        <Button onClick={openNew}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Ghi nhận phế liệu
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader className="pb-1"><CardTitle className="text-sm text-amber-700">Chờ xử lý</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-amber-700">{totalWaiting.toFixed(1)} kg</p></CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader className="pb-1"><CardTitle className="text-sm text-blue-700">Đã nghiền</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-blue-700">{totalGround.toFixed(1)} kg</p></CardContent>
        </Card>
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-1"><CardTitle className="text-sm text-green-700">Đã tái sử dụng</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-green-700">{totalUsed.toFixed(1)} kg</p></CardContent>
        </Card>
        <Card className="border-gray-200">
          <CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Đã huỷ bỏ</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-gray-500">{totalDisposed.toFixed(1)} kg</p></CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Label>Nguồn:</Label>
          <Select value={filterSource} onValueChange={setFilterSource}>
            <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tất cả</SelectItem>
              {Object.entries(SOURCE_TYPE_META).map(([s, m]) => <SelectItem key={s} value={s}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-2">
          <Label>Trạng thái:</Label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">Tất cả</SelectItem>
              {Object.entries(RECYCLE_STATUS_META).map(([s, m]) => <SelectItem key={s} value={s}>{m.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <span className="text-sm text-muted-foreground">{filtered.length} lot</span>
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Số lot</TableHead>
              <TableHead>Nguồn</TableHead>
              <TableHead>Mã liệu</TableHead>
              <TableHead>Màu</TableHead>
              <TableHead>Khối lượng (kg)</TableHead>
              <TableHead>Lệnh SX</TableHead>
              <TableHead>Tái sử dụng</TableHead>
              <TableHead>Trạng thái TL</TableHead>
              <TableHead>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">Chưa có bản ghi phế liệu</TableCell></TableRow>
            )}
            {filtered.map((s) => {
              const srcMeta = SOURCE_TYPE_META[s.sourceType] ?? { label: s.sourceType, variant: "secondary" as const };
              const statusMeta = RECYCLE_STATUS_META[s.recycleStatus] ?? { label: s.recycleStatus, color: "" };
              return (
                <TableRow key={s.id}>
                  <TableCell className="font-mono text-sm">{s.lotNo}</TableCell>
                  <TableCell><Badge variant={srcMeta.variant}>{srcMeta.label}</Badge></TableCell>
                  <TableCell>{s.materialCode ?? "—"}</TableCell>
                  <TableCell>{s.color ?? "—"}</TableCell>
                  <TableCell className="font-medium">{s.weightKg.toFixed(1)}</TableCell>
                  <TableCell className="font-mono text-xs">{s.productionOrderNo ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={s.reusable ? "default" : "destructive"}>{s.reusable ? "Có" : "Không"}</Badge>
                  </TableCell>
                  <TableCell><span className={`font-medium ${statusMeta.color}`}>{statusMeta.label}</span></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => openEdit(s)}>
                        <Edit2 className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="destructive" onClick={() => setDeleteId(s.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* FORM DIALOG */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật phế liệu" : "Ghi nhận phế liệu mới"}</DialogTitle>
            <DialogDescription>Nhập thông tin đuôi keo, SP NG, phế liệu hoặc liệu nghiền.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-2">
            <div className="space-y-1">
              <Label>Số lot <span className="text-red-500">*</span></Label>
              <Input value={form.lotNo} onChange={(e) => setF("lotNo", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Loại nguồn</Label>
              <Select value={form.sourceType} onValueChange={(v) => setF("sourceType", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="runner">Đuôi keo (Runner)</SelectItem>
                  <SelectItem value="ng_product">SP NG</SelectItem>
                  <SelectItem value="scrap">Phế liệu nghiền</SelectItem>
                  <SelectItem value="regrind">Liệu tái chế còn dùng được</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Mã liệu</Label>
              <Input value={form.materialCode} onChange={(e) => setF("materialCode", e.target.value)} placeholder="VD: PP-HOMO-MFI12" />
            </div>
            <div className="space-y-1">
              <Label>Màu sắc</Label>
              <Input value={form.color} onChange={(e) => setF("color", e.target.value)} placeholder="VD: Trắng, Đen..." />
            </div>
            <div className="space-y-1">
              <Label>Khối lượng (kg) <span className="text-red-500">*</span></Label>
              <Input type="number" step="0.01" value={form.weightKg} onChange={(e) => setF("weightKg", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Lệnh sản xuất</Label>
              <Input value={form.productionOrderNo} onChange={(e) => setF("productionOrderNo", e.target.value)} placeholder="VD: PO-001" />
            </div>
            <div className="space-y-1">
              <Label>Máy</Label>
              <Select value={form.machineId ? String(form.machineId) : NONE} onValueChange={(v) => setF("machineId", v === NONE ? null : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Chọn máy" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Không chọn —</SelectItem>
                  {machines.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Trạng thái tái chế</Label>
              <Select value={form.recycleStatus} onValueChange={(v) => setF("recycleStatus", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="waiting">Chờ xử lý</SelectItem>
                  <SelectItem value="ground">Đã nghiền</SelectItem>
                  <SelectItem value="mixed">Đã trộn</SelectItem>
                  <SelectItem value="used">Đã dùng</SelectItem>
                  <SelectItem value="disposed">Đã huỷ</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Có thể tái sử dụng?</Label>
              <Select value={form.reusable ? "yes" : "no"} onValueChange={(v) => setF("reusable", v === "yes")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Có</SelectItem>
                  <SelectItem value="no">Không</SelectItem>
                </SelectContent>
              </Select>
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

      {/* DELETE */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
            <AlertDialogDescription>Xoá bản ghi phế liệu này? Hành động không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={async () => { await deleteMutation.mutateAsync({ id: deleteId! }); setDeleteId(null); refetch(); }}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
