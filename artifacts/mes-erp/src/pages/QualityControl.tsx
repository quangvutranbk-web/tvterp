import { useState } from "react";
import {
  useListQualityInspections, useCreateQualityInspection, useUpdateQualityInspection, useDeleteQualityInspection,
  useListProductionOrders, useListProducts, useListWorkers,
  getListQualityInspectionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Edit2, Trash2, X, CheckCircle2, XCircle, ClipboardCheck } from "lucide-react";
import { format } from "date-fns";

const TYPE_LABELS: Record<string, string> = { incoming: "Nhập vào", in_process: "Trong quá trình", final: "Xuất xưởng" };
const STATUS_VARIANT: Record<string, "default"|"secondary"|"destructive"|"outline"> = { approved: "default", pending: "secondary", rejected: "destructive", in_progress: "outline" };
const STATUS_LABELS: Record<string, string> = { pending: "Chờ kiểm tra", in_progress: "Đang kiểm tra", approved: "Đạt", rejected: "Không đạt" };
const SEV_LABELS: Record<string, string> = { minor: "Nhẹ", major: "Trung bình", critical: "Nghiêm trọng" };

type DefectForm = { defectType: string; quantity: string; severity: string; description: string; actionTaken: string; };
type QCForm = {
  code: string; type: string; productionOrderId: string; productId: string; inspectorId: string;
  inspectedQty: string; passedQty: string; failedQty: string; status: string; notes: string;
  defects: DefectForm[];
};
const emptyDefect: DefectForm = { defectType: "", quantity: "1", severity: "minor", description: "", actionTaken: "" };
const NONE = "__none__";
const emptyForm: QCForm = { code: "", type: "in_process", productionOrderId: NONE, productId: "", inspectorId: NONE, inspectedQty: "", passedQty: "", failedQty: "0", status: "pending", notes: "", defects: [] };

export function QualityControl() {
  const qc = useQueryClient();
  const { data: inspections, isLoading } = useListQualityInspections();
  const { data: prodOrders } = useListProductionOrders();
  const { data: products } = useListProducts();
  const { data: workers } = useListWorkers();
  const createMut = useCreateQualityInspection();
  const updateMut = useUpdateQualityInspection();
  const deleteMut = useDeleteQualityInspection();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<QCForm>(emptyForm);
  const [activeTab, setActiveTab] = useState<string>("all");
  const setF = (k: keyof QCForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(emptyForm); setOpen(true); };
  const openEdit = (i: any) => {
    setEditId(i.id);
    setForm({
      code: i.code, type: i.type,
      productionOrderId: i.productionOrderId ? String(i.productionOrderId) : NONE,
      productId: i.productId ? String(i.productId) : "",
      inspectorId: i.inspectorId ? String(i.inspectorId) : NONE,
      inspectedQty: String(i.inspectedQty), passedQty: String(i.passedQty),
      failedQty: String(i.failedQty), status: i.status, notes: i.notes ?? "",
      defects: (i.defects ?? []).map((d: any) => ({ defectType: d.defectType, quantity: String(d.quantity), severity: d.severity, description: d.description ?? "", actionTaken: d.actionTaken ?? "" })),
    });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code) return;
    const payload = {
      code: form.code, type: form.type,
      productionOrderId: form.productionOrderId && form.productionOrderId !== NONE ? Number(form.productionOrderId) : null,
      productId: form.productId ? Number(form.productId) : null,
      inspectorId: form.inspectorId && form.inspectorId !== NONE ? Number(form.inspectorId) : null,
      inspectedQty: Number(form.inspectedQty), passedQty: Number(form.passedQty), failedQty: Number(form.failedQty),
      status: form.status, notes: form.notes || null,
      defects: form.defects.filter((d) => d.defectType).map((d) => ({ defectType: d.defectType, quantity: Number(d.quantity), severity: d.severity, description: d.description || null, actionTaken: d.actionTaken || null })),
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListQualityInspectionsQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa phiếu kiểm tra này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListQualityInspectionsQueryKey() });
  };
  const addDefect = () => setForm((f) => ({ ...f, defects: [...f.defects, { ...emptyDefect }] }));
  const removeDefect = (i: number) => setForm((f) => ({ ...f, defects: f.defects.filter((_, j) => j !== i) }));
  const updateDefect = (i: number, k: keyof DefectForm, v: string) => setForm((f) => ({ ...f, defects: f.defects.map((d, j) => j === i ? { ...d, [k]: v } : d) }));

  const filtered = inspections?.filter((i) => activeTab === "all" || i.type === activeTab) ?? [];
  const passRate = inspections?.length ? Math.round(inspections.reduce((a, i) => a + (i.inspectedQty > 0 ? i.passedQty / i.inspectedQty : 0), 0) / inspections.length * 100) : 0;
  const totalDefects = inspections?.reduce((a, i) => a + i.failedQty, 0) ?? 0;
  const totalInspected = inspections?.reduce((a, i) => a + i.inspectedQty, 0) ?? 0;

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Kiểm Soát Chất Lượng (QC)</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Tạo phiếu KT</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <ClipboardCheck className="h-8 w-8 text-primary" />
          <div><div className="text-2xl font-bold">{inspections?.length ?? 0}</div><div className="text-sm text-muted-foreground">Tổng phiếu KT</div></div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <div><div className="text-2xl font-bold text-emerald-600">{passRate}%</div><div className="text-sm text-muted-foreground">Tỉ lệ đạt TB</div></div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <XCircle className="h-8 w-8 text-destructive" />
          <div><div className="text-2xl font-bold text-destructive">{totalDefects}</div><div className="text-sm text-muted-foreground">Tổng SP lỗi / {totalInspected} KT</div></div>
        </CardContent></Card>
      </div>

      <div className="flex gap-2">
        {["all", "incoming", "in_process", "final"].map((t) => (
          <Button key={t} variant={activeTab === t ? "default" : "outline"} size="sm" onClick={() => setActiveTab(t)}>
            {t === "all" ? "Tất cả" : TYPE_LABELS[t]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Loại KT</TableHead>
                <TableHead>Lệnh SX</TableHead>
                <TableHead>Người KT</TableHead>
                <TableHead>Số lượng KT</TableHead>
                <TableHead>Kết quả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((i) => {
                const rate = i.inspectedQty > 0 ? Math.round(i.passedQty / i.inspectedQty * 100) : 0;
                return (
                  <TableRow key={i.id}>
                    <TableCell className="font-mono font-semibold">{i.code}</TableCell>
                    <TableCell><Badge variant="outline">{TYPE_LABELS[i.type] ?? i.type}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">{i.productionOrderCode ?? "—"}</TableCell>
                    <TableCell>{i.inspectorName ?? "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={rate} className={`h-2 w-16 ${rate < 80 ? "[&>div]:bg-destructive" : "[&>div]:bg-emerald-500"}`} />
                        <span className="text-xs font-mono">{i.passedQty}/{i.inspectedQty}</span>
                      </div>
                      {i.failedQty > 0 && <div className="text-xs text-destructive mt-0.5">{i.failedQty} lỗi · {(i as any).defects?.length ?? 0} loại</div>}
                    </TableCell>
                    <TableCell><span className={`text-sm font-bold ${rate >= 95 ? "text-emerald-600" : rate >= 80 ? "text-yellow-600" : "text-destructive"}`}>{rate}%</span></TableCell>
                    <TableCell><Badge variant={STATUS_VARIANT[i.status] ?? "secondary"}>{STATUS_LABELS[i.status] ?? i.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(i)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(i.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật phiếu KT" : "Tạo phiếu kiểm tra mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Mã phiếu</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="QC-2026-000X" /></div>
              <div><Label>Loại kiểm tra</Label>
                <Select value={form.type} onValueChange={(v) => setF("type", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="incoming">Nhập vào</SelectItem>
                    <SelectItem value="in_process">Trong quá trình</SelectItem>
                    <SelectItem value="final">Xuất xưởng</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Chờ KT</SelectItem>
                    <SelectItem value="in_progress">Đang KT</SelectItem>
                    <SelectItem value="approved">Đạt</SelectItem>
                    <SelectItem value="rejected">Không đạt</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Lệnh sản xuất</Label>
                <Select value={form.productionOrderId} onValueChange={(v) => setF("productionOrderId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn lệnh SX" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không có —</SelectItem>
                    {prodOrders?.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.code}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Người kiểm tra</Label>
                <Select value={form.inspectorId} onValueChange={(v) => setF("inspectorId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn kiểm tra viên" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không chọn —</SelectItem>
                    {workers?.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.fullName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Số lượng kiểm tra</Label><Input type="number" value={form.inspectedQty} onChange={(e) => setF("inspectedQty", e.target.value)} /></div>
              <div><Label>Số lượng đạt</Label><Input type="number" value={form.passedQty} onChange={(e) => setF("passedQty", e.target.value)} /></div>
              <div><Label>Số lượng lỗi</Label><Input type="number" value={form.failedQty} onChange={(e) => setF("failedQty", e.target.value)} /></div>
            </div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>
            <div className="border rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Lỗi phát hiện ({form.defects.length})</Label>
                <Button type="button" variant="outline" size="sm" onClick={addDefect}><Plus className="mr-1 h-3 w-3" /> Thêm lỗi</Button>
              </div>
              {form.defects.map((d, i) => (
                <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-start border-b pb-2">
                  <div>
                    <Input placeholder="Loại lỗi (bavia, lõm, nứt...)" value={d.defectType} onChange={(e) => updateDefect(i, "defectType", e.target.value)} />
                    <Input className="mt-1" placeholder="Ghi chú lỗi" value={d.description} onChange={(e) => updateDefect(i, "description", e.target.value)} />
                  </div>
                  <div>
                    <Input type="number" placeholder="Số lượng" value={d.quantity} onChange={(e) => updateDefect(i, "quantity", e.target.value)} />
                  </div>
                  <div>
                    <Select value={d.severity} onValueChange={(v) => updateDefect(i, "severity", v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="minor">Nhẹ</SelectItem>
                        <SelectItem value="major">Trung bình</SelectItem>
                        <SelectItem value="critical">Nghiêm trọng</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeDefect(i)}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              {form.defects.length === 0 && <p className="text-sm text-muted-foreground">Chưa ghi nhận lỗi nào.</p>}
            </div>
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
