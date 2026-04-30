import { useState } from "react";
import {
  useListDowntimeRecords,
  useCreateDowntimeRecord,
  useUpdateDowntimeRecord,
  useDeleteDowntimeRecord,
  useGetDowntimeDashboard,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, Trash2, AlertTriangle, Clock, Wrench, ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DOWNTIME_TYPES = [
  { value: "su_co_may", label: "Sự cố máy" },
  { value: "thay_khuon", label: "Thay khuôn" },
  { value: "cho_lieu", label: "Chờ liệu" },
  { value: "cho_nguoi", label: "Chờ người" },
  { value: "cho_qc", label: "Chờ QC" },
  { value: "cho_ky_thuat", label: "Chờ kỹ thuật" },
  { value: "chinh_may", label: "Chỉnh máy" },
  { value: "bao_tri", label: "Bảo trì" },
  { value: "mat_dien", label: "Mất điện" },
  { value: "other", label: "Khác" },
];

const STATUSES = [
  { value: "open", label: "Đang mở", color: "destructive" as const },
  { value: "in_progress", label: "Đang xử lý", color: "secondary" as const },
  { value: "resolved", label: "Đã giải quyết", color: "default" as const },
];

type FormData = {
  machineId: string;
  productionOrderNo: string;
  downtimeType: string;
  startTime: string;
  endTime: string;
  reason: string;
  responsibleDepartment: string;
  actionTaken: string;
  status: string;
  createdBy: string;
};

const blank: FormData = {
  machineId: "",
  productionOrderNo: "",
  downtimeType: "su_co_may",
  startTime: "",
  endTime: "",
  reason: "",
  responsibleDepartment: "",
  actionTaken: "",
  status: "open",
  createdBy: "admin",
};

function toLocalDatetimeInput(isoStr: string | null) {
  if (!isoStr) return "";
  const d = new Date(isoStr);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtMinutes(minutes: number) {
  if (minutes < 60) return `${minutes} phút`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}p` : `${h}h`;
}

export default function DowntimeManagement() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(blank);
  const [filterStatus, setFilterStatus] = useState("__all__");

  const { data: records = [], refetch } = useListDowntimeRecords({});
  const { data: dashboard } = useGetDowntimeDashboard({});
  const createMut = useCreateDowntimeRecord();
  const updateMut = useUpdateDowntimeRecord();
  const deleteMut = useDeleteDowntimeRecord();

  const filtered = filterStatus === "__all__" ? records : records.filter((r) => r.status === filterStatus);

  function openCreate() {
    setEditId(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(r: (typeof records)[0]) {
    setEditId(r.id);
    setForm({
      machineId: r.machineId != null ? String(r.machineId) : "",
      productionOrderNo: r.productionOrderNo ?? "",
      downtimeType: r.downtimeType,
      startTime: toLocalDatetimeInput(r.startTime),
      endTime: toLocalDatetimeInput(r.endTime ?? null),
      reason: r.reason ?? "",
      responsibleDepartment: r.responsibleDepartment ?? "",
      actionTaken: r.actionTaken ?? "",
      status: r.status,
      createdBy: r.createdBy ?? "admin",
    });
    setOpen(true);
  }

  async function handleSave() {
    const payload = {
      machineId: form.machineId ? Number(form.machineId) : null,
      productionOrderNo: form.productionOrderNo || null,
      downtimeType: form.downtimeType,
      startTime: new Date(form.startTime).toISOString(),
      endTime: form.endTime ? new Date(form.endTime).toISOString() : null,
      reason: form.reason || null,
      responsibleDepartment: form.responsibleDepartment || null,
      actionTaken: form.actionTaken || null,
      status: form.status,
      createdBy: form.createdBy || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật sự cố dừng máy" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã ghi nhận sự cố dừng máy" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Xóa sự cố này?")) return;
    await deleteMut.mutateAsync({ id });
    toast({ title: "Đã xóa" });
    refetch();
  }

  const totalMin = dashboard?.totalDowntimeMinutes ?? 0;
  const openCount = dashboard?.openCount ?? 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dừng máy & sự cố</h1>
          <p className="text-muted-foreground text-sm">Ghi nhận và phân tích nguyên nhân dừng máy</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Ghi nhận dừng máy
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-lg"><Clock className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng thời gian dừng</p>
                <p className="text-xl font-bold text-red-600">{fmtMinutes(totalMin)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-lg"><AlertTriangle className="w-5 h-5 text-orange-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Sự cố đang mở</p>
                <p className="text-2xl font-bold text-orange-600">{openCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-lg"><Wrench className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng sự cố</p>
                <p className="text-2xl font-bold">{records.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg"><ChevronDown className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">TB mỗi sự cố</p>
                <p className="text-xl font-bold">{records.length > 0 ? fmtMinutes(Math.round(totalMin / records.length)) : "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top causes and by-machine */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dashboard && (dashboard.top5Reasons as Array<{ reason: string; count: number }>).length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Top 5 nguyên nhân dừng máy</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(dashboard.top5Reasons as Array<{ reason: string; count: number }>).map((r, i) => (
                <div key={i} className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">{r.reason}</span>
                  <Badge variant="outline">{r.count} lần</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
        {dashboard && (dashboard.byType as Array<{ type: string; minutes: number; count: number }>).length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Dừng máy theo loại</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {(dashboard.byType as Array<{ type: string; minutes: number; count: number }>).map((t) => {
                const label = DOWNTIME_TYPES.find((x) => x.value === t.type)?.label ?? t.type;
                return (
                  <div key={t.type} className="flex items-center justify-between">
                    <span className="text-sm">{label}</span>
                    <div className="flex gap-2 items-center">
                      <Badge variant="outline">{t.count} lần</Badge>
                      <span className="text-xs text-muted-foreground">{fmtMinutes(Math.round(t.minutes))}</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Danh sách sự cố ({filtered.length})</CardTitle>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Lọc trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Máy</TableHead>
                <TableHead>Loại sự cố</TableHead>
                <TableHead>Bắt đầu</TableHead>
                <TableHead>Thời gian</TableHead>
                <TableHead>Nguyên nhân</TableHead>
                <TableHead>Bộ phận</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : (
                filtered.map((r) => {
                  const typeLabel = DOWNTIME_TYPES.find((t) => t.value === r.downtimeType)?.label ?? r.downtimeType;
                  const statusObj = STATUSES.find((s) => s.value === r.status);
                  const duration = r.durationMinutes != null ? fmtMinutes(Math.round(parseFloat(String(r.durationMinutes)))) : "Đang chạy...";
                  return (
                    <TableRow key={r.id} className={r.status === "open" ? "bg-red-50" : ""}>
                      <TableCell className="font-medium">{r.machineId != null ? `Máy ${r.machineId}` : "—"}</TableCell>
                      <TableCell>{typeLabel}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(r.startTime).toLocaleString("vi-VN")}
                      </TableCell>
                      <TableCell className={r.status === "open" ? "font-medium text-red-600" : ""}>{duration}</TableCell>
                      <TableCell className="max-w-32 truncate" title={r.reason ?? ""}>{r.reason ?? "—"}</TableCell>
                      <TableCell>{r.responsibleDepartment ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusObj?.color ?? "outline"}>{statusObj?.label ?? r.status}</Badge>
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
            <DialogTitle>{editId ? "Cập nhật sự cố" : "Ghi nhận dừng máy"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Máy (ID)</Label>
              <Input type="number" value={form.machineId} onChange={(e) => setForm({ ...form, machineId: e.target.value })} placeholder="1, 2, 3..." />
            </div>
            <div className="space-y-1">
              <Label>Lệnh SX</Label>
              <Input value={form.productionOrderNo} onChange={(e) => setForm({ ...form, productionOrderNo: e.target.value })} placeholder="PO-2026-..." />
            </div>
            <div className="space-y-1">
              <Label>Loại sự cố</Label>
              <Select value={form.downtimeType} onValueChange={(v) => setForm({ ...form, downtimeType: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DOWNTIME_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Bộ phận chịu trách nhiệm</Label>
              <Input value={form.responsibleDepartment} onChange={(e) => setForm({ ...form, responsibleDepartment: e.target.value })} placeholder="Kỹ thuật máy..." />
            </div>
            <div className="space-y-1">
              <Label>Bắt đầu dừng</Label>
              <Input type="datetime-local" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Kết thúc (để trống nếu chưa xong)</Label>
              <Input type="datetime-local" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Người tạo</Label>
              <Input value={form.createdBy} onChange={(e) => setForm({ ...form, createdBy: e.target.value })} />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Nguyên nhân</Label>
              <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Mô tả nguyên nhân..." />
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Hành động đã thực hiện</Label>
              <Input value={form.actionTaken} onChange={(e) => setForm({ ...form, actionTaken: e.target.value })} placeholder="Biện pháp xử lý..." />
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
