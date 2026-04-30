import { useState } from "react";
import {
  useListMixingInstructions,
  useCreateMixingInstruction,
  useUpdateMixingInstruction,
  useDeleteMixingInstruction,
  useReleaseMixingInstruction,
  useRecycleOptimize,
  useListProductionInstructions,
  useListScrapMaterials,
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
import { PlusCircle, CheckCircle, Trash2, Calculator, FlaskConical } from "lucide-react";
import type { MixingInstruction, RecycleOptimizeResult } from "@workspace/api-client-react";

const STATUS_META: Record<string, { label: string; variant: "default"|"secondary"|"destructive"|"outline" }> = {
  draft:     { label: "Nháp",        variant: "secondary" },
  released:  { label: "Đã phát lệnh", variant: "default" },
  mixed:     { label: "Đã trộn",      variant: "outline" },
  used:      { label: "Đã dùng",      variant: "outline" },
  cancelled: { label: "Đã huỷ",       variant: "destructive" },
};

const NONE = "__none__";

const emptyForm = {
  mixingInstructionNo: "",
  productionInstructionNo: "",
  productionInstructionId: null as number | null,
  productId: null as number | null,
  bomVersion: "",
  plannedQty: 0,
  virginMaterialCode: "",
  recycledMaterialCode: "",
  colorMasterbatchCode: "",
  additiveCode: "",
  requiredTotalMaterialKg: 0,
  virginMaterialKg: 0,
  recycledMaterialKg: 0,
  colorMasterbatchKg: 0,
  additiveKg: 0,
  allowedRecyclePercent: 0,
  actualRecyclePercent: 0,
  recycledLotNo: "",
  mixedBy: "",
  status: "draft",
  notes: "",
};

export function MixingInstruction() {
  const { toast } = useToast();
  const { data: mixings = [], refetch } = useListMixingInstructions({});
  const { data: productionInstructions = [] } = useListProductionInstructions({});
  const { data: scrapMaterials = [] } = useListScrapMaterials({});

  const createMutation = useCreateMixingInstruction();
  const updateMutation = useUpdateMixingInstruction();
  const deleteMutation = useDeleteMixingInstruction();
  const releaseMutation = useReleaseMixingInstruction();
  const optimizeMutation = useRecycleOptimize();

  const [form, setForm] = useState({ ...emptyForm });
  const [editId, setEditId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [releaseId, setReleaseId] = useState<number | null>(null);
  const [releaseBy, setReleaseBy] = useState("admin");
  const [optimizeResult, setOptimizeResult] = useState<RecycleOptimizeResult | null>(null);
  const [filterStatus, setFilterStatus] = useState("__all__");

  const setF = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  function openNew() {
    const now = new Date();
    const dateStr = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,"0")}${String(now.getDate()).padStart(2,"0")}`;
    setForm({ ...emptyForm, mixingInstructionNo: `MI-${dateStr}-${Math.floor(Math.random()*900)+100}` });
    setEditId(null);
    setOptimizeResult(null);
    setDialogOpen(true);
  }

  function openEdit(mi: MixingInstruction) {
    setForm({
      mixingInstructionNo: mi.mixingInstructionNo,
      productionInstructionNo: mi.productionInstructionNo,
      productionInstructionId: mi.productionInstructionId ?? null,
      productId: mi.productId ?? null,
      bomVersion: mi.bomVersion ?? "",
      plannedQty: mi.plannedQty,
      virginMaterialCode: mi.virginMaterialCode ?? "",
      recycledMaterialCode: mi.recycledMaterialCode ?? "",
      colorMasterbatchCode: mi.colorMasterbatchCode ?? "",
      additiveCode: mi.additiveCode ?? "",
      requiredTotalMaterialKg: mi.requiredTotalMaterialKg,
      virginMaterialKg: mi.virginMaterialKg,
      recycledMaterialKg: mi.recycledMaterialKg,
      colorMasterbatchKg: mi.colorMasterbatchKg,
      additiveKg: mi.additiveKg,
      allowedRecyclePercent: mi.allowedRecyclePercent,
      actualRecyclePercent: mi.actualRecyclePercent,
      recycledLotNo: mi.recycledLotNo ?? "",
      mixedBy: mi.mixedBy ?? "",
      status: mi.status,
      notes: mi.notes ?? "",
    });
    setEditId(mi.id);
    setOptimizeResult(null);
    setDialogOpen(true);
  }

  async function handleOptimize() {
    if (!form.requiredTotalMaterialKg || !form.allowedRecyclePercent) {
      toast({ title: "Nhập đủ thông tin để tính toán", variant: "destructive" });
      return;
    }
    const availableKg = scrapMaterials
      .filter((s) => s.reusable && s.recycleStatus === "waiting")
      .reduce((acc, s) => acc + s.weightKg, 0);

    try {
      const result = await optimizeMutation.mutateAsync({
        data: {
          productId: form.productId ?? 1,
          plannedQty: form.plannedQty,
          availableRecycledKg: availableKg,
          productWeightKg: form.requiredTotalMaterialKg / Math.max(form.plannedQty, 1),
          maxRecyclePercent: form.allowedRecyclePercent,
          scrapRate: 2,
          colorMasterbatchPercent: form.colorMasterbatchKg > 0 ? (form.colorMasterbatchKg / form.requiredTotalMaterialKg) * 100 : 2.5,
          additivePercent: form.additiveKg > 0 ? (form.additiveKg / form.requiredTotalMaterialKg) * 100 : 0.5,
        },
      });
      setOptimizeResult(result);
      setF("recycledMaterialKg", result.suggestedRecycledKg);
      setF("virginMaterialKg", result.virginMaterialKg);
      setF("colorMasterbatchKg", result.colorMasterbatchKg);
      setF("additiveKg", result.additiveKg);
      setF("actualRecyclePercent", result.actualRecyclePercent);
      toast({ title: `Tối ưu: tiết kiệm ${result.virginSavedKg.toFixed(2)} kg liệu zin` });
    } catch {
      toast({ title: "Lỗi tính toán", variant: "destructive" });
    }
  }

  async function handleSave() {
    const payload = {
      mixingInstructionNo: form.mixingInstructionNo,
      productionInstructionNo: form.productionInstructionNo,
      productionInstructionId: form.productionInstructionId,
      productId: form.productId,
      bomVersion: form.bomVersion || null,
      plannedQty: Number(form.plannedQty),
      virginMaterialCode: form.virginMaterialCode || null,
      recycledMaterialCode: form.recycledMaterialCode || null,
      colorMasterbatchCode: form.colorMasterbatchCode || null,
      additiveCode: form.additiveCode || null,
      requiredTotalMaterialKg: Number(form.requiredTotalMaterialKg),
      virginMaterialKg: Number(form.virginMaterialKg),
      recycledMaterialKg: Number(form.recycledMaterialKg),
      colorMasterbatchKg: Number(form.colorMasterbatchKg),
      additiveKg: Number(form.additiveKg),
      allowedRecyclePercent: Number(form.allowedRecyclePercent),
      actualRecyclePercent: Number(form.actualRecyclePercent),
      recycledLotNo: form.recycledLotNo || null,
      mixedBy: form.mixedBy || null,
      status: form.status,
      notes: form.notes || null,
    };
    try {
      if (editId) {
        await updateMutation.mutateAsync({ id: editId, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      toast({ title: editId ? "Đã cập nhật" : "Đã tạo chỉ thị trộn liệu" });
      setDialogOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi", description: "Không thể lưu", variant: "destructive" });
    }
  }

  async function handleRelease() {
    if (!releaseId) return;
    try {
      await releaseMutation.mutateAsync({ id: releaseId, data: { approvedBy: releaseBy } });
      toast({ title: "Đã phát lệnh trộn liệu" });
      setReleaseId(null);
      refetch();
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
  }

  const filtered = filterStatus === "__all__" ? mixings : mixings.filter((m) => m.status === filterStatus);
  const availableScrap = scrapMaterials.filter((s) => s.reusable && s.recycleStatus === "waiting").reduce((a, s) => a + s.weightKg, 0);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-6 w-6 text-purple-600" />
          <h1 className="text-2xl font-bold">Chỉ thị trộn liệu</h1>
        </div>
        <Button onClick={openNew}>
          <PlusCircle className="h-4 w-4 mr-2" />
          Tạo chỉ thị trộn
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Tổng chỉ thị</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{mixings.length}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Đã phát lệnh</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-green-600">{mixings.filter(m => m.status === "released").length}</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Liệu tái chế sẵn có</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-blue-600">{availableScrap.toFixed(1)} kg</p></CardContent></Card>
        <Card><CardHeader className="pb-1"><CardTitle className="text-sm text-muted-foreground">Liệu zin tiết kiệm</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold text-emerald-600">{mixings.reduce((a, m) => a + (m.recycledMaterialKg ?? 0), 0).toFixed(1)} kg</p></CardContent></Card>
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
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Số chỉ thị</TableHead>
              <TableHead>Lệnh sản xuất</TableHead>
              <TableHead>SL kế hoạch</TableHead>
              <TableHead>Tổng liệu (kg)</TableHead>
              <TableHead>Liệu zin (kg)</TableHead>
              <TableHead>Liệu tái chế (kg)</TableHead>
              <TableHead>Tỷ lệ TC %</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">Chưa có chỉ thị trộn liệu</TableCell></TableRow>
            )}
            {filtered.map((mi) => {
              const meta = STATUS_META[mi.status] ?? { label: mi.status, variant: "secondary" as const };
              const recycleOk = mi.actualRecyclePercent <= mi.allowedRecyclePercent;
              return (
                <TableRow key={mi.id}>
                  <TableCell className="font-mono text-sm">{mi.mixingInstructionNo}</TableCell>
                  <TableCell className="font-mono text-sm">{mi.productionInstructionNo}</TableCell>
                  <TableCell>{mi.plannedQty.toLocaleString()}</TableCell>
                  <TableCell>{mi.requiredTotalMaterialKg.toFixed(1)}</TableCell>
                  <TableCell>{mi.virginMaterialKg.toFixed(1)}</TableCell>
                  <TableCell>{mi.recycledMaterialKg.toFixed(1)}</TableCell>
                  <TableCell>
                    <span className={recycleOk ? "text-green-600 font-medium" : "text-red-600 font-medium"}>
                      {mi.actualRecyclePercent.toFixed(1)}% / {mi.allowedRecyclePercent}%
                    </span>
                    {!recycleOk && <span className="ml-1 text-red-500 text-xs">⚠ Vượt BOM!</span>}
                  </TableCell>
                  <TableCell><Badge variant={meta.variant}>{meta.label}</Badge></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => openEdit(mi)}>
                        <span className="text-xs">Xem</span>
                      </Button>
                      {mi.status === "draft" && (
                        <>
                          <Button size="sm" onClick={() => { setReleaseId(mi.id); setReleaseBy("admin"); }}>
                            <CheckCircle className="h-3.5 w-3.5 mr-1" />Phát
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => setDeleteId(mi.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </>
                      )}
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
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Sửa chỉ thị trộn liệu" : "Tạo chỉ thị trộn liệu"}</DialogTitle>
            <DialogDescription>Tỷ lệ tái chế không được vượt quá giới hạn BOM.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Số chỉ thị trộn <span className="text-red-500">*</span></Label>
                <Input value={form.mixingInstructionNo} onChange={(e) => setF("mixingInstructionNo", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Chỉ thị sản xuất <span className="text-red-500">*</span></Label>
                <Select value={form.productionInstructionNo || NONE} onValueChange={(v) => {
                  if (v === NONE) { setF("productionInstructionNo", ""); setF("productionInstructionId", null); return; }
                  const pi = productionInstructions.find((p) => p.instructionNo === v);
                  if (pi) {
                    setF("productionInstructionNo", pi.instructionNo);
                    setF("productionInstructionId", pi.id);
                    setF("plannedQty", pi.plannedQty);
                    setF("productId", pi.productId ?? null);
                    setF("bomVersion", pi.bomVersion ?? "");
                  }
                }}>
                  <SelectTrigger><SelectValue placeholder="Chọn lệnh SX" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Chọn lệnh sản xuất —</SelectItem>
                    {productionInstructions.map((pi) => <SelectItem key={pi.id} value={pi.instructionNo}>{pi.instructionNo} — {pi.productName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Số lượng kế hoạch</Label>
                <Input type="number" value={form.plannedQty} onChange={(e) => setF("plannedQty", Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label>Tổng liệu cần (kg)</Label>
                <Input type="number" step="0.001" value={form.requiredTotalMaterialKg} onChange={(e) => setF("requiredTotalMaterialKg", Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label>Tỷ lệ TC cho phép (%)</Label>
                <Input type="number" value={form.allowedRecyclePercent} onChange={(e) => setF("allowedRecyclePercent", Number(e.target.value))} />
              </div>
            </div>

            {/* Recycle Optimize Button */}
            <div className="flex items-center gap-3 p-3 bg-purple-50 rounded-lg border border-purple-200">
              <Calculator className="h-5 w-5 text-purple-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium">Tối ưu tái chế</p>
                <p className="text-xs text-muted-foreground">Liệu tái chế có thể dùng: <strong>{availableScrap.toFixed(1)} kg</strong></p>
              </div>
              <Button type="button" size="sm" variant="outline" onClick={handleOptimize} disabled={optimizeMutation.isPending}>
                <Calculator className="h-4 w-4 mr-1" />Tính tối ưu
              </Button>
            </div>

            {optimizeResult && (
              <div className="p-3 bg-green-50 rounded-lg border border-green-200 space-y-1 text-sm">
                <p className="font-medium text-green-800">Kết quả tối ưu:</p>
                <div className="grid grid-cols-3 gap-x-4">
                  <span>Tổng liệu cần: <strong>{optimizeResult.requiredTotalMaterialKg.toFixed(2)} kg</strong></span>
                  <span>Tái chế đề xuất: <strong>{optimizeResult.suggestedRecycledKg.toFixed(2)} kg</strong></span>
                  <span>Liệu zin cần: <strong>{optimizeResult.virginMaterialKg.toFixed(2)} kg</strong></span>
                  <span>TC tối đa cho phép: <strong>{optimizeResult.maxAllowedRecycledKg.toFixed(2)} kg</strong></span>
                  <span>Tỷ lệ TC thực: <strong>{optimizeResult.actualRecyclePercent.toFixed(1)}%</strong></span>
                  <span className="text-green-700 font-semibold">Tiết kiệm liệu zin: {optimizeResult.virginSavedKg.toFixed(2)} kg</span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t pt-3">
              <div className="space-y-1">
                <Label>Mã liệu zin</Label>
                <Input value={form.virginMaterialCode} onChange={(e) => setF("virginMaterialCode", e.target.value)} placeholder="VD: PP-HOMO-MFI12" />
              </div>
              <div className="space-y-1">
                <Label>Liệu zin (kg)</Label>
                <Input type="number" step="0.001" value={form.virginMaterialKg} onChange={(e) => setF("virginMaterialKg", Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label>Lot tái chế</Label>
                <Select value={form.recycledLotNo || NONE} onValueChange={(v) => setF("recycledLotNo", v === NONE ? "" : v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn lot tái chế" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không dùng tái chế —</SelectItem>
                    {scrapMaterials.filter(s => s.reusable && (s.recycleStatus === "waiting" || s.recycleStatus === "ground")).map((s) => (
                      <SelectItem key={s.id} value={s.lotNo}>{s.lotNo} ({s.weightKg.toFixed(1)} kg — {s.sourceType})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Liệu tái chế (kg)</Label>
                <Input type="number" step="0.001" value={form.recycledMaterialKg}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setF("recycledMaterialKg", v);
                    if (form.requiredTotalMaterialKg > 0) setF("actualRecyclePercent", (v / form.requiredTotalMaterialKg * 100).toFixed(2));
                  }} />
              </div>
              <div className="space-y-1">
                <Label>Mã màu masterbatch</Label>
                <Input value={form.colorMasterbatchCode} onChange={(e) => setF("colorMasterbatchCode", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Màu masterbatch (kg)</Label>
                <Input type="number" step="0.001" value={form.colorMasterbatchKg} onChange={(e) => setF("colorMasterbatchKg", Number(e.target.value))} />
              </div>
              <div className="space-y-1">
                <Label>Mã phụ gia</Label>
                <Input value={form.additiveCode} onChange={(e) => setF("additiveCode", e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>Phụ gia (kg)</Label>
                <Input type="number" step="0.001" value={form.additiveKg} onChange={(e) => setF("additiveKg", Number(e.target.value))} />
              </div>
            </div>

            {/* Recycle % validation */}
            {form.allowedRecyclePercent > 0 && form.actualRecyclePercent > form.allowedRecyclePercent && (
              <div className="p-2 bg-red-50 border border-red-300 rounded text-sm text-red-700 font-medium">
                ⚠ Tỷ lệ tái chế thực ({Number(form.actualRecyclePercent).toFixed(1)}%) vượt giới hạn BOM ({form.allowedRecyclePercent}%)!
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t pt-3">
              <div className="space-y-1">
                <Label>Tỷ lệ TC thực (%)</Label>
                <Input type="number" step="0.01" value={form.actualRecyclePercent} readOnly className="bg-muted" />
              </div>
              <div className="space-y-1">
                <Label>Người trộn</Label>
                <Input value={form.mixedBy} onChange={(e) => setF("mixedBy", e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1">
                <Label>Ghi chú</Label>
                <Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
            <Button
              onClick={handleSave}
              disabled={createMutation.isPending || updateMutation.isPending || (form.allowedRecyclePercent > 0 && Number(form.actualRecyclePercent) > form.allowedRecyclePercent)}
            >
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* RELEASE DIALOG */}
      <Dialog open={!!releaseId} onOpenChange={() => setReleaseId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Phát lệnh trộn liệu</DialogTitle>
            <DialogDescription>Chỉ lệnh trộn đã phát mới được dùng cho sản xuất.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Người phê duyệt</Label>
            <Input value={releaseBy} onChange={(e) => setReleaseBy(e.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReleaseId(null)}>Huỷ</Button>
            <Button onClick={handleRelease} disabled={releaseMutation.isPending}>Xác nhận</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
            <AlertDialogDescription>Xoá chỉ thị trộn liệu này? Hành động không thể hoàn tác.</AlertDialogDescription>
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
