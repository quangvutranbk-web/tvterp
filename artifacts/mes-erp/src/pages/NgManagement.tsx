import { useState } from "react";
import {
  useListNgRecords, useCreateNgRecord, useUpdateNgRecord,
  useSuggestCountermeasures,
  useListProducts, useListMachines,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, AlertTriangle, CheckCircle, Clock, Lightbulb } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const NG_TYPES = [
  { value: "flash", label: "Bavia (Flash)" },
  { value: "sink_mark", label: "Lõm bề mặt (Sink Mark)" },
  { value: "short_shot", label: "Thiếu nhựa (Short Shot)" },
  { value: "warping", label: "Cong vênh (Warping)" },
  { value: "color_deviation", label: "Lệch màu" },
  { value: "dimension_deviation", label: "Lệch kích thước" },
  { value: "weight_deviation", label: "Lệch trọng lượng" },
  { value: "bubble", label: "Bọt khí (Bubble)" },
  { value: "contamination", label: "Tạp chất" },
  { value: "other", label: "Khác" },
];

const STATUS_OPTIONS = [
  { value: "open", label: "Mở" },
  { value: "in_progress", label: "Đang xử lý" },
  { value: "closed", label: "Đã đóng" },
];

function NgTypeBadge({ type }: { type: string }) {
  const label = NG_TYPES.find((t) => t.value === type)?.label ?? type;
  return <Badge variant="outline" className="text-xs">{label}</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "open") return <Badge className="bg-red-100 text-red-700">Mở</Badge>;
  if (status === "in_progress") return <Badge className="bg-yellow-100 text-yellow-700">Đang xử lý</Badge>;
  if (status === "closed") return <Badge className="bg-green-100 text-green-700">Đã đóng</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}

type NgForm = {
  productionOrderNo: string; productId: string; machineId: string;
  ngType: string; ngQty: string; note: string;
  recordDate: string; responsiblePerson: string; shift: string;
  rootCause: string; correctiveAction: string; preventiveAction: string;
  costEstimate: string; status: string;
};
const blank: NgForm = {
  productionOrderNo: "", productId: "", machineId: "",
  ngType: "flash", ngQty: "1", note: "",
  recordDate: "", responsiblePerson: "", shift: "",
  rootCause: "", correctiveAction: "", preventiveAction: "",
  costEstimate: "", status: "open",
};

export default function NgManagement() {
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [ngTypeFilter, setNgTypeFilter] = useState("__all__");
  const [dialog, setDialog] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [form, setForm] = useState<NgForm>(blank);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const { toast } = useToast();

  const { data: ngRecords = [], refetch } = useListNgRecords(
    {
      status: statusFilter !== "__all__" ? statusFilter : undefined,
      ngType: ngTypeFilter !== "__all__" ? ngTypeFilter : undefined,
    },
    { query: { enabled: true } as any }
  );

  const { data: suggestions = [], refetch: refetchSuggestions } = useSuggestCountermeasures(
    { ngType: form.ngType },
    { query: { enabled: showSuggestions && !!form.ngType } as any }
  );

  const { data: products = [] } = useListProducts();
  const { data: machines = [] } = useListMachines();

  const createM = useCreateNgRecord();
  const updateM = useUpdateNgRecord();

  function openAdd() { setEditRec(null); setForm(blank); setShowSuggestions(false); setDialog(true); }
  function openEdit(r: any) {
    setEditRec(r);
    setForm({
      productionOrderNo: r.productionOrderNo ?? "", productId: String(r.productId ?? ""), machineId: String(r.machineId ?? ""),
      ngType: r.ngType, ngQty: String(r.ngQty), note: r.note ?? "",
      recordDate: r.recordDate ?? "", responsiblePerson: r.responsiblePerson ?? "", shift: r.shift ?? "",
      rootCause: r.rootCause ?? "", correctiveAction: r.correctiveAction ?? "", preventiveAction: r.preventiveAction ?? "",
      costEstimate: r.costEstimate != null ? String(r.costEstimate) : "",
      status: r.status,
    });
    setShowSuggestions(false);
    setDialog(true);
  }

  async function save() {
    const payload = {
      productionOrderNo: form.productionOrderNo || null,
      productId: form.productId ? Number(form.productId) : null,
      machineId: form.machineId ? Number(form.machineId) : null,
      ngType: form.ngType, ngQty: Number(form.ngQty), note: form.note || null,
      recordDate: form.recordDate || null, responsiblePerson: form.responsiblePerson || null,
      shift: form.shift || null,
      rootCause: form.rootCause || null, correctiveAction: form.correctiveAction || null,
      preventiveAction: form.preventiveAction || null,
      costEstimate: form.costEstimate ? Number(form.costEstimate) : null,
      status: form.status,
    };
    try {
      if (editRec) await updateM.mutateAsync({ id: editRec.id, data: payload });
      else await createM.mutateAsync({ data: payload });
      toast({ title: "Đã lưu" }); setDialog(false); refetch();
    } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  const totalNG = ngRecords.reduce((s, r) => s + r.ngQty, 0);
  const openCount = ngRecords.filter((r) => r.status === "open").length;
  const closedCount = ngRecords.filter((r) => r.status === "closed").length;
  const totalCost = ngRecords.reduce((s, r) => s + (r.costEstimate ?? 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quản lý sản phẩm NG</h1>
        <p className="text-muted-foreground">Ghi nhận, phân loại, và theo dõi xử lý NG. Gợi ý biện pháp khắc phục từ CSDL.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><AlertTriangle className="h-4 w-4 text-red-500" /><span className="text-xs text-muted-foreground">Tổng NG</span></div><p className="text-2xl font-bold text-red-600">{totalNG.toLocaleString()}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Clock className="h-4 w-4 text-orange-500" /><span className="text-xs text-muted-foreground">Còn mở</span></div><p className="text-2xl font-bold text-orange-600">{openCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><CheckCircle className="h-4 w-4 text-green-500" /><span className="text-xs text-muted-foreground">Đã đóng</span></div><p className="text-2xl font-bold text-green-600">{closedCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><span className="text-orange-500 font-bold text-xs">₫</span><span className="text-xs text-muted-foreground">Tổng chi phí ước tính</span></div><p className="text-lg font-bold">{totalCost > 0 ? `${(totalCost / 1000).toFixed(0)}K₫` : "—"}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
          <div className="flex gap-2 flex-wrap items-center">
            <CardTitle className="text-base">Danh sách NG</CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả</SelectItem>
                {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={ngTypeFilter} onValueChange={setNgTypeFilter}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả loại NG</SelectItem>
                {NG_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4 mr-1" />Ghi nhận NG</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loại NG</TableHead>
                <TableHead>Lệnh SX</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Máy</TableHead>
                <TableHead className="text-right">SL NG</TableHead>
                <TableHead>Ngày ghi</TableHead>
                <TableHead>Phụ trách</TableHead>
                <TableHead>Nguyên nhân</TableHead>
                <TableHead>Chi phí</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {ngRecords.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : ngRecords.map((r) => (
                <TableRow key={r.id} className={r.status === "open" ? "bg-red-50" : ""}>
                  <TableCell><NgTypeBadge type={r.ngType} /></TableCell>
                  <TableCell className="font-mono text-xs">{r.productionOrderNo ?? "—"}</TableCell>
                  <TableCell>{r.productName ?? (r.productId ? `SP #${r.productId}` : "—")}</TableCell>
                  <TableCell>{r.machineName ?? (r.machineId ? `M #${r.machineId}` : "—")}</TableCell>
                  <TableCell className="text-right font-bold text-red-600">{r.ngQty}</TableCell>
                  <TableCell className="text-xs">{r.recordDate ?? (r.createdAt ? new Date(r.createdAt).toLocaleDateString("vi-VN") : "—")}</TableCell>
                  <TableCell>{r.responsiblePerson ?? "—"}</TableCell>
                  <TableCell className="text-sm max-w-32 truncate" title={r.rootCause ?? ""}>{r.rootCause ?? "—"}</TableCell>
                  <TableCell className="text-sm">{r.costEstimate != null ? `${(Number(r.costEstimate) / 1000).toFixed(0)}K₫` : "—"}</TableCell>
                  <TableCell><StatusBadge status={r.status} /></TableCell>
                  <TableCell className="text-right">
                    <Button size="icon" variant="ghost" onClick={() => openEdit(r)}><Pencil className="h-3 w-3" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* NG Record Dialog */}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{editRec ? "Cập nhật NG" : "Ghi nhận NG mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2 max-h-[65vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Lệnh SX</Label><Input value={form.productionOrderNo} onChange={(e) => setForm((f) => ({ ...f, productionOrderNo: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Sản phẩm</Label>
                <Select value={form.productId || "__none__"} onValueChange={(v) => setForm((f) => ({ ...f, productId: v === "__none__" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                  <SelectContent><SelectItem value="__none__">-- Chọn --</SelectItem>{products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
                </Select></div>
              <div className="space-y-1"><Label>Máy</Label>
                <Select value={form.machineId || "__none__"} onValueChange={(v) => setForm((f) => ({ ...f, machineId: v === "__none__" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Chọn" /></SelectTrigger>
                  <SelectContent><SelectItem value="__none__">-- Chọn --</SelectItem>{machines.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.name}</SelectItem>)}</SelectContent>
                </Select></div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1 col-span-2">
                <Label>Loại NG</Label>
                <Select value={form.ngType} onValueChange={(v) => setForm((f) => ({ ...f, ngType: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{NG_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1"><Label>Số lượng NG</Label><Input type="number" value={form.ngQty} onChange={(e) => setForm((f) => ({ ...f, ngQty: e.target.value }))} /></div>
            </div>

            {/* Countermeasure suggestion button */}
            <div className="flex items-center gap-2">
              <Button size="sm" variant="outline" type="button" onClick={() => { setShowSuggestions(true); refetchSuggestions(); }}>
                <Lightbulb className="h-4 w-4 mr-1 text-yellow-500" />Gợi ý biện pháp từ CSDL
              </Button>
            </div>
            {showSuggestions && Array.isArray(suggestions) && suggestions.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-3 space-y-2">
                <p className="text-xs font-semibold text-yellow-700">Biện pháp đã hiệu quả trước đây ({suggestions.length} gợi ý):</p>
                {(suggestions as any[]).map((s, i) => (
                  <div key={s.id ?? i} className="text-xs text-yellow-800 border-b border-yellow-100 pb-1">
                    <p className="font-medium">{s.problem}</p>
                    {s.temporaryAction && <p className="text-yellow-700">Tạm thời: {s.temporaryAction}</p>}
                    {s.permanentAction && (
                      <Button size="sm" variant="ghost" className="h-5 text-xs mt-1 text-yellow-700" onClick={() => setForm((f) => ({ ...f, correctiveAction: s.permanentAction }))}>
                        Áp dụng →
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            )}
            {showSuggestions && Array.isArray(suggestions) && suggestions.length === 0 && (
              <p className="text-xs text-muted-foreground italic">Chưa có biện pháp gợi ý cho loại NG này.</p>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Ngày ghi nhận</Label><Input type="date" value={form.recordDate} onChange={(e) => setForm((f) => ({ ...f, recordDate: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Người phụ trách</Label><Input value={form.responsiblePerson} onChange={(e) => setForm((f) => ({ ...f, responsiblePerson: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Ca làm việc</Label>
                <Select value={form.shift || "__none__"} onValueChange={(v) => setForm((f) => ({ ...f, shift: v === "__none__" ? "" : v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="__none__">--</SelectItem><SelectItem value="day">Ca ngày</SelectItem><SelectItem value="night">Ca đêm</SelectItem><SelectItem value="morning">Ca sáng</SelectItem></SelectContent>
                </Select></div>
            </div>
            <div className="space-y-1"><Label>Ghi chú / Mô tả chi tiết</Label><Textarea value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} rows={2} /></div>
            <div className="space-y-1"><Label>Nguyên nhân gốc rễ</Label><Textarea value={form.rootCause} onChange={(e) => setForm((f) => ({ ...f, rootCause: e.target.value }))} rows={2} /></div>
            <div className="space-y-1"><Label>Biện pháp khắc phục tạm thời</Label><Textarea value={form.correctiveAction} onChange={(e) => setForm((f) => ({ ...f, correctiveAction: e.target.value }))} rows={2} /></div>
            <div className="space-y-1"><Label>Biện pháp phòng ngừa lâu dài</Label><Textarea value={form.preventiveAction} onChange={(e) => setForm((f) => ({ ...f, preventiveAction: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Chi phí ước tính (VNĐ)</Label><Input type="number" value={form.costEstimate} onChange={(e) => setForm((f) => ({ ...f, costEstimate: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                </Select></div>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialog(false)}>Huỷ</Button><Button onClick={save}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
