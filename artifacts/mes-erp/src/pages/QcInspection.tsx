import { useState } from "react";
import { useListQcInspections, useCreateQcInspection, useUpdateQcInspection, useListProducts, useListMachines } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, AlertTriangle, CheckCircle, Clock, Scale } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type InspResult = "ok" | "ng" | "pending";
const RESULT_OPTIONS: { value: InspResult; label: string }[] = [{ value: "ok", label: "OK" }, { value: "ng", label: "NG" }, { value: "pending", label: "Chờ" }];

function ResultBadge({ result }: { result: string }) {
  if (result === "ok") return <Badge className="bg-green-100 text-green-700">OK</Badge>;
  if (result === "ng") return <Badge className="bg-red-100 text-red-700">NG</Badge>;
  return <Badge variant="outline">Chờ</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  if (status === "ok") return <Badge className="bg-green-100 text-green-700">OK</Badge>;
  if (status === "ng") return <Badge className="bg-red-100 text-red-700">NG</Badge>;
  if (status === "overdue") return <Badge className="bg-orange-100 text-orange-700">Quá hạn</Badge>;
  return <Badge variant="outline">Chờ kiểm</Badge>;
}

function WeightBadge({ status }: { status?: string | null }) {
  if (!status || status === "ok") return null;
  if (status === "overweight") return <Badge className="bg-orange-100 text-orange-700">Nặng hơn TC</Badge>;
  if (status === "underweight") return <Badge className="bg-red-100 text-red-700">Nhẹ hơn TC</Badge>;
  return null;
}

type IForm = {
  productionOrderNo: string; productId: string; machineId: string; inspector: string;
  scheduledTime: string; inspectionTime: string; productWeightG: string;
  visualResult: string; dimensionResult: string; colorResult: string;
  sampleQty: string; okQty: string; ngQty: string; status: string; note: string;
};
const blank: IForm = {
  productionOrderNo: "", productId: "", machineId: "", inspector: "",
  scheduledTime: "", inspectionTime: "", productWeightG: "",
  visualResult: "pending", dimensionResult: "pending", colorResult: "pending",
  sampleQty: "5", okQty: "0", ngQty: "0", status: "pending", note: "",
};

export default function QcInspection() {
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [dialog, setDialog] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [form, setForm] = useState<IForm>(blank);
  const { toast } = useToast();

  const { data: inspections = [], refetch } = useListQcInspections(
    { status: statusFilter !== "__all__" ? statusFilter : undefined },
    { query: { enabled: true } as any }
  );
  const { data: products = [] } = useListProducts();
  const { data: machines = [] } = useListMachines();

  const createM = useCreateQcInspection();
  const updateM = useUpdateQcInspection();

  function openAdd() { setEditRec(null); setForm(blank); setDialog(true); }
  function openEdit(r: any) {
    setEditRec(r);
    setForm({
      productionOrderNo: r.productionOrderNo ?? "", productId: String(r.productId ?? ""), machineId: String(r.machineId ?? ""),
      inspector: r.inspector ?? "", scheduledTime: r.scheduledTime ? r.scheduledTime.slice(0, 16) : "",
      inspectionTime: r.inspectionTime ? r.inspectionTime.slice(0, 16) : "",
      productWeightG: r.productWeightG != null ? String(r.productWeightG) : "",
      visualResult: r.visualResult, dimensionResult: r.dimensionResult, colorResult: r.colorResult,
      sampleQty: String(r.sampleQty), okQty: String(r.okQty), ngQty: String(r.ngQty),
      status: r.status, note: r.note ?? "",
    });
    setDialog(true);
  }

  async function save() {
    const payload = {
      productionOrderNo: form.productionOrderNo || null, productId: form.productId ? Number(form.productId) : null,
      machineId: form.machineId ? Number(form.machineId) : null,
      inspector: form.inspector || null, scheduledTime: form.scheduledTime || null,
      inspectionTime: form.inspectionTime || null,
      productWeightG: form.productWeightG ? Number(form.productWeightG) : null,
      visualResult: form.visualResult, dimensionResult: form.dimensionResult, colorResult: form.colorResult,
      sampleQty: Number(form.sampleQty), okQty: Number(form.okQty), ngQty: Number(form.ngQty),
      status: form.status, note: form.note || null,
    };
    try {
      if (editRec) await updateM.mutateAsync({ id: editRec.id, data: payload });
      else await createM.mutateAsync({ data: payload });
      toast({ title: "Đã lưu" }); setDialog(false); refetch();
    } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  const total = inspections.length;
  const okCount = inspections.filter((i) => i.status === "ok").length;
  const overdueCount = inspections.filter((i) => i.status === "overdue").length;
  const pendingCount = inspections.filter((i) => i.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Kiểm tra chất lượng 2 giờ/lần</h1>
        <p className="text-muted-foreground">Theo dõi lịch kiểm tra QC theo từng lệnh sản xuất. Cảnh báo quá hạn tự động.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Clock className="h-4 w-4 text-blue-500" /><span className="text-xs text-muted-foreground">Tổng lần kiểm</span></div><p className="text-2xl font-bold">{total}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><CheckCircle className="h-4 w-4 text-green-500" /><span className="text-xs text-muted-foreground">Đạt (OK)</span></div><p className="text-2xl font-bold text-green-600">{okCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><AlertTriangle className="h-4 w-4 text-orange-500" /><span className="text-xs text-muted-foreground">Quá hạn</span></div><p className="text-2xl font-bold text-orange-600">{overdueCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Clock className="h-4 w-4 text-yellow-500" /><span className="text-xs text-muted-foreground">Chờ kiểm</span></div><p className="text-2xl font-bold text-yellow-600">{pendingCount}</p></CardContent></Card>
      </div>

      {overdueCount > 0 && (
        <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg text-orange-700 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span><strong>{overdueCount} lần kiểm tra đang quá hạn!</strong> Cần tiến hành kiểm ngay.</span>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div className="flex gap-2 items-center">
            <CardTitle className="text-base">Danh sách kiểm tra</CardTitle>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả</SelectItem>
                <SelectItem value="ok">OK</SelectItem>
                <SelectItem value="ng">NG</SelectItem>
                <SelectItem value="overdue">Quá hạn</SelectItem>
                <SelectItem value="pending">Chờ kiểm</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4 mr-1" />Ghi nhận kiểm</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lệnh SX</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Máy</TableHead>
                <TableHead>Lịch kiểm</TableHead>
                <TableHead>Thời gian kiểm</TableHead>
                <TableHead>QC</TableHead>
                <TableHead>Trọng lượng</TableHead>
                <TableHead>Ngoại quan</TableHead>
                <TableHead>Kích thước</TableHead>
                <TableHead>Màu sắc</TableHead>
                <TableHead className="text-right">Mẫu/OK/NG</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inspections.length === 0 ? (
                <TableRow><TableCell colSpan={13} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : inspections.map((r) => (
                <TableRow key={r.id} className={r.status === "overdue" ? "bg-orange-50" : r.status === "ng" ? "bg-red-50" : ""}>
                  <TableCell className="font-mono text-sm">{r.productionOrderNo ?? "—"}</TableCell>
                  <TableCell>{r.productName ?? (r.productId ? `SP #${r.productId}` : "—")}</TableCell>
                  <TableCell>{r.machineName ?? (r.machineId ? `M #${r.machineId}` : "—")}</TableCell>
                  <TableCell className="text-xs">{r.scheduledTime ? new Date(r.scheduledTime).toLocaleString("vi-VN") : "—"}</TableCell>
                  <TableCell className="text-xs">{r.inspectionTime ? new Date(r.inspectionTime).toLocaleString("vi-VN") : <span className="text-muted-foreground">Chưa kiểm</span>}</TableCell>
                  <TableCell>{r.inspector ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span className="text-sm">{r.productWeightG != null ? `${r.productWeightG}g` : "—"}</span>
                      <WeightBadge status={r.weightStatus} />
                    </div>
                  </TableCell>
                  <TableCell><ResultBadge result={r.visualResult} /></TableCell>
                  <TableCell><ResultBadge result={r.dimensionResult} /></TableCell>
                  <TableCell><ResultBadge result={r.colorResult} /></TableCell>
                  <TableCell className="text-right text-sm">{r.sampleQty}/{r.okQty}/{r.ngQty}</TableCell>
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

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editRec ? "Cập nhật kiểm tra" : "Ghi nhận kiểm tra QC"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2 max-h-[60vh] overflow-y-auto pr-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Lệnh SX</Label><Input value={form.productionOrderNo} onChange={(e) => setForm((f) => ({ ...f, productionOrderNo: e.target.value }))} /></div>
              <div className="space-y-1"><Label>QC thực hiện</Label><Input value={form.inspector} onChange={(e) => setForm((f) => ({ ...f, inspector: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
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
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Thời gian lên lịch</Label><Input type="datetime-local" value={form.scheduledTime} onChange={(e) => setForm((f) => ({ ...f, scheduledTime: e.target.value }))} /></div>
              <div className="space-y-1"><Label>Thời gian thực kiểm</Label><Input type="datetime-local" value={form.inspectionTime} onChange={(e) => setForm((f) => ({ ...f, inspectionTime: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Trọng lượng sản phẩm (g)</Label><Input type="number" step="0.1" value={form.productWeightG} onChange={(e) => setForm((f) => ({ ...f, productWeightG: e.target.value }))} placeholder="Nhập gram" /></div>
            <div className="grid grid-cols-3 gap-2">
              {(["visualResult", "dimensionResult", "colorResult"] as const).map((field, i) => (
                <div key={field} className="space-y-1">
                  <Label>{["Ngoại quan", "Kích thước", "Màu sắc"][i]}</Label>
                  <Select value={form[field]} onValueChange={(v) => setForm((f) => ({ ...f, [field]: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{RESULT_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1"><Label>Số mẫu</Label><Input type="number" value={form.sampleQty} onChange={(e) => setForm((f) => ({ ...f, sampleQty: e.target.value }))} /></div>
              <div className="space-y-1"><Label>OK</Label><Input type="number" value={form.okQty} onChange={(e) => setForm((f) => ({ ...f, okQty: e.target.value }))} /></div>
              <div className="space-y-1"><Label>NG</Label><Input type="number" value={form.ngQty} onChange={(e) => setForm((f) => ({ ...f, ngQty: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Kết quả tổng</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="ok">OK - Đạt</SelectItem><SelectItem value="ng">NG - Không đạt</SelectItem><SelectItem value="pending">Chờ kiểm</SelectItem></SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Ghi chú</Label><Textarea value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} rows={2} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialog(false)}>Huỷ</Button><Button onClick={save}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
