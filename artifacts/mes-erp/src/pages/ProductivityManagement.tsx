import { useState, useMemo } from "react";
import {
  useListProductivityRecords,
  useCreateProductivityRecord,
  useUpdateProductivityRecord,
  useDeleteProductivityRecord,
  useGetProductivityDashboard,
} from "@workspace/api-client-react";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Pencil, Trash2, TrendingUp, BarChart3, Clock, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const SHIFTS = [
  "Ca 1 (6:00-18:00)",
  "Ca 2 (18:00-6:00)",
  "Ca 3 (6:00-14:00)",
  "Ca 4 (14:00-22:00)",
];

type FormData = {
  productionOrderNo: string;
  machineId: string;
  productId: string;
  workerId: string;
  shift: string;
  startTime: string;
  endTime: string;
  plannedQty: string;
  actualOkQty: string;
  actualNgQty: string;
  standardCycleTime: string;
  cavity: string;
  notes: string;
};

const blank: FormData = {
  productionOrderNo: "",
  machineId: "",
  productId: "",
  workerId: "",
  shift: "Ca 1 (6:00-18:00)",
  startTime: "",
  endTime: "",
  plannedQty: "0",
  actualOkQty: "0",
  actualNgQty: "0",
  standardCycleTime: "",
  cavity: "1",
  notes: "",
};

function toLocalDatetimeInput(isoStr: string) {
  const d = new Date(isoStr);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function ProductivityManagement() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(blank);
  const [filterShift, setFilterShift] = useState("__all__");

  const { data: records = [], refetch } = useListProductivityRecords({});
  const { data: dashboard } = useGetProductivityDashboard({});
  const createMut = useCreateProductivityRecord();
  const updateMut = useUpdateProductivityRecord();
  const deleteMut = useDeleteProductivityRecord();

  const filtered = useMemo(() => {
    if (filterShift === "__all__") return records;
    return records.filter((r) => r.shift === filterShift);
  }, [records, filterShift]);

  function openCreate() {
    setEditId(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(r: (typeof records)[0]) {
    setEditId(r.id);
    setForm({
      productionOrderNo: r.productionOrderNo ?? "",
      machineId: r.machineId != null ? String(r.machineId) : "",
      productId: r.productId != null ? String(r.productId) : "",
      workerId: r.workerId != null ? String(r.workerId) : "",
      shift: r.shift ?? "Ca 1 (6:00-18:00)",
      startTime: toLocalDatetimeInput(r.startTime),
      endTime: toLocalDatetimeInput(r.endTime),
      plannedQty: String(r.plannedQty),
      actualOkQty: String(r.actualOkQty),
      actualNgQty: String(r.actualNgQty),
      standardCycleTime: r.standardCycleTime != null ? String(r.standardCycleTime) : "",
      cavity: String(r.cavity),
      notes: r.notes ?? "",
    });
    setOpen(true);
  }

  async function handleSave() {
    const payload = {
      productionOrderNo: form.productionOrderNo || null,
      machineId: form.machineId ? Number(form.machineId) : null,
      productId: form.productId ? Number(form.productId) : null,
      workerId: form.workerId ? Number(form.workerId) : null,
      shift: form.shift || null,
      startTime: new Date(form.startTime).toISOString(),
      endTime: new Date(form.endTime).toISOString(),
      plannedQty: Number(form.plannedQty),
      actualOkQty: Number(form.actualOkQty),
      actualNgQty: Number(form.actualNgQty),
      standardCycleTime: form.standardCycleTime ? Number(form.standardCycleTime) : null,
      cavity: Number(form.cavity) || 1,
      notes: form.notes || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật bản ghi năng suất" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã tạo bản ghi năng suất" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Xóa bản ghi này?")) return;
    await deleteMut.mutateAsync({ id });
    toast({ title: "Đã xóa" });
    refetch();
  }

  function fmt(n: number | null | undefined, digits = 0) {
    if (n == null) return "—";
    return Number(n).toLocaleString("vi-VN", { maximumFractionDigits: digits });
  }

  const totalOk = dashboard?.totalOkQty ?? 0;
  const totalNg = dashboard?.totalNgQty ?? 0;
  const avgEff = dashboard?.avgEfficiencyPercent ?? 0;
  const avgPerHour = dashboard?.avgProductivityPerHour ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Năng suất sản xuất</h1>
          <p className="text-muted-foreground text-sm">Quản lý và theo dõi năng suất theo giờ, ca, ngày</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Thêm bản ghi
        </Button>
      </div>

      {/* Dashboard KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg"><TrendingUp className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng sản lượng OK</p>
                <p className="text-2xl font-bold text-green-600">{fmt(totalOk)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-lg"><Target className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng NG</p>
                <p className="text-2xl font-bold text-red-600">{fmt(totalNg)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-lg"><BarChart3 className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Hiệu suất TB</p>
                <p className="text-2xl font-bold text-blue-600">{fmt(avgEff, 1)}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-purple-100 p-2 rounded-lg"><Clock className="w-5 h-5 text-purple-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Năng suất TB/giờ</p>
                <p className="text-2xl font-bold text-purple-600">{fmt(avgPerHour, 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* By shift breakdown */}
      {dashboard && dashboard.byShift.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sản lượng theo ca</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {(dashboard.byShift as Array<{ shift: string; okQty: number; ngQty: number }>).map((s) => (
                <div key={s.shift} className="border rounded-lg p-3 space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{s.shift}</p>
                  <p className="text-green-600 font-semibold">OK: {fmt(s.okQty)}</p>
                  <p className="text-red-500 text-sm">NG: {fmt(s.ngQty)}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter + table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Chi tiết bản ghi ({filtered.length})</CardTitle>
            <Select value={filterShift} onValueChange={setFilterShift}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Lọc theo ca" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả ca</SelectItem>
                {SHIFTS.map((s) => (
                  <SelectItem key={s} value={s}>{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lệnh SX</TableHead>
                <TableHead>Máy</TableHead>
                <TableHead>Ca</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead className="text-right">KH</TableHead>
                <TableHead className="text-right">OK</TableHead>
                <TableHead className="text-right">NG</TableHead>
                <TableHead className="text-right">Năng suất/h</TableHead>
                <TableHead className="text-right">Ca 12h</TableHead>
                <TableHead className="text-right">Ngày 24h</TableHead>
                <TableHead className="text-right">Hiệu suất</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : (
                filtered.map((r) => {
                  const eff = r.efficiencyPercent != null ? parseFloat(String(r.efficiencyPercent)) : null;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.productionOrderNo ?? "—"}</TableCell>
                      <TableCell>{r.machineId != null ? `Máy ${r.machineId}` : "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{r.shift ?? "—"}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(r.startTime).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-right">{fmt(r.plannedQty)}</TableCell>
                      <TableCell className="text-right text-green-600 font-medium">{fmt(r.actualOkQty)}</TableCell>
                      <TableCell className="text-right text-red-500">{fmt(r.actualNgQty)}</TableCell>
                      <TableCell className="text-right font-medium">{fmt(r.productivityPerHour != null ? parseFloat(String(r.productivityPerHour)) : null)}</TableCell>
                      <TableCell className="text-right">{fmt(r.productivityPerShift12h != null ? parseFloat(String(r.productivityPerShift12h)) : null)}</TableCell>
                      <TableCell className="text-right">{fmt(r.productivityPerDay24h != null ? parseFloat(String(r.productivityPerDay24h)) : null)}</TableCell>
                      <TableCell className="text-right">
                        {eff != null ? (
                          <Badge variant={eff >= 90 ? "default" : eff >= 75 ? "secondary" : "destructive"}>
                            {eff.toFixed(1)}%
                          </Badge>
                        ) : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(r)}><Pencil className="w-3 h-3" /></Button>
                          <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(r.id)}><Trash2 className="w-3 h-3" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật bản ghi năng suất" : "Thêm bản ghi năng suất"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Lệnh SX</Label>
              <Input value={form.productionOrderNo} onChange={(e) => setForm({ ...form, productionOrderNo: e.target.value })} placeholder="PO-2026-..." />
            </div>
            <div className="space-y-1">
              <Label>Ca sản xuất</Label>
              <Select value={form.shift} onValueChange={(v) => setForm({ ...form, shift: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SHIFTS.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Máy (ID)</Label>
              <Input type="number" value={form.machineId} onChange={(e) => setForm({ ...form, machineId: e.target.value })} placeholder="1, 2, 3..." />
            </div>
            <div className="space-y-1">
              <Label>Số khoang (Cavity)</Label>
              <Input type="number" value={form.cavity} onChange={(e) => setForm({ ...form, cavity: e.target.value })} min="1" />
            </div>
            <div className="space-y-1">
              <Label>Bắt đầu</Label>
              <Input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Kết thúc</Label>
              <Input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Số lượng kế hoạch</Label>
              <Input type="number" value={form.plannedQty} onChange={(e) => setForm({ ...form, plannedQty: e.target.value })} min="0" />
            </div>
            <div className="space-y-1">
              <Label>CT chuẩn (giây/shot)</Label>
              <Input type="number" value={form.standardCycleTime} onChange={(e) => setForm({ ...form, standardCycleTime: e.target.value })} placeholder="18" />
            </div>
            <div className="space-y-1">
              <Label>Sản lượng OK</Label>
              <Input type="number" value={form.actualOkQty} onChange={(e) => setForm({ ...form, actualOkQty: e.target.value })} min="0" />
            </div>
            <div className="space-y-1">
              <Label>Sản lượng NG</Label>
              <Input type="number" value={form.actualNgQty} onChange={(e) => setForm({ ...form, actualNgQty: e.target.value })} min="0" />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Ghi chú</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
