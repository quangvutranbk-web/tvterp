import { useState } from "react";
import {
  useListMaintenanceLogs, useCreateMaintenanceLog, useUpdateMaintenanceLog, useDeleteMaintenanceLog,
  useListMachines, useListMolds,
  getListMaintenanceLogsQueryKey,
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
import { Plus, Edit2, Trash2, Wrench, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { format } from "date-fns";

const TYPE_LABELS: Record<string, string> = { preventive: "Phòng ngừa", breakdown: "Sự cố", corrective: "Khắc phục", inspection: "Kiểm tra định kỳ" };
const TYPE_VARIANTS: Record<string, "default"|"secondary"|"destructive"|"outline"> = { preventive: "default", breakdown: "destructive", corrective: "outline", inspection: "secondary" };
const STATUS_LABELS: Record<string, string> = { open: "Cần thực hiện", in_progress: "Đang làm", completed: "Hoàn thành", cancelled: "Đã hủy" };
const STATUS_VARIANTS: Record<string, "default"|"secondary"|"destructive"|"outline"> = { open: "destructive", in_progress: "outline", completed: "default", cancelled: "secondary" };

type MLogForm = {
  machineId: string; moldId: string; type: string; title: string; description: string;
  performedBy: string; downtimeHours: string; status: string; scheduledDate: string; completedDate: string;
};
const NONE = "__none__";
const empty: MLogForm = { machineId: NONE, moldId: NONE, type: "preventive", title: "", description: "", performedBy: "", downtimeHours: "0", status: "open", scheduledDate: "", completedDate: "" };

function toDateInput(iso: string | null | undefined) {
  if (!iso) return "";
  return iso.split("T")[0];
}

export function Maintenance() {
  const qc = useQueryClient();
  const { data: logs, isLoading } = useListMaintenanceLogs();
  const { data: machines } = useListMachines();
  const { data: molds } = useListMolds();
  const createMut = useCreateMaintenanceLog();
  const updateMut = useUpdateMaintenanceLog();
  const deleteMut = useDeleteMaintenanceLog();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MLogForm>(empty);
  const [filter, setFilter] = useState("all");
  const setF = (k: keyof MLogForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (l: any) => {
    setEditId(l.id);
    setForm({
      machineId: l.machineId ? String(l.machineId) : NONE,
      moldId: l.moldId ? String(l.moldId) : NONE,
      type: l.type, title: l.title, description: l.description ?? "",
      performedBy: l.performedBy ?? "", downtimeHours: String(l.downtimeHours),
      status: l.status, scheduledDate: toDateInput(l.scheduledDate), completedDate: toDateInput(l.completedDate),
    });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.title) return;
    const payload = {
      machineId: form.machineId && form.machineId !== NONE ? Number(form.machineId) : null,
      moldId: form.moldId && form.moldId !== NONE ? Number(form.moldId) : null,
      type: form.type, title: form.title, description: form.description || null,
      performedBy: form.performedBy || null, downtimeHours: Number(form.downtimeHours),
      status: form.status,
      scheduledDate: form.scheduledDate ? new Date(form.scheduledDate).toISOString() : null,
      completedDate: form.completedDate ? new Date(form.completedDate).toISOString() : null,
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListMaintenanceLogsQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa nhật ký bảo trì này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMaintenanceLogsQueryKey() });
  };

  const filtered = logs?.filter((l) => filter === "all" || l.status === filter) ?? [];
  const openCount = logs?.filter((l) => l.status === "open").length ?? 0;
  const completedCount = logs?.filter((l) => l.status === "completed").length ?? 0;
  const totalDowntime = logs?.reduce((a, l) => a + l.downtimeHours, 0) ?? 0;

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Bảo Trì Máy & Khuôn</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Tạo lệnh bảo trì</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className={openCount > 0 ? "border-destructive/50" : ""}>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className={`h-8 w-8 ${openCount > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            <div><div className={`text-2xl font-bold ${openCount > 0 ? "text-destructive" : ""}`}>{openCount}</div><div className="text-sm text-muted-foreground">Cần thực hiện</div></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" />
            <div><div className="text-2xl font-bold text-emerald-600">{completedCount}</div><div className="text-sm text-muted-foreground">Đã hoàn thành</div></div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <Clock className="h-8 w-8 text-primary" />
            <div><div className="text-2xl font-bold">{totalDowntime}h</div><div className="text-sm text-muted-foreground">Tổng giờ downtime</div></div>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-2">
        {["all", "open", "in_progress", "completed"].map((s) => (
          <Button key={s} variant={filter === s ? "default" : "outline"} size="sm" onClick={() => setFilter(s)}>
            {s === "all" ? "Tất cả" : STATUS_LABELS[s]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tiêu đề</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Máy / Khuôn</TableHead>
                <TableHead>Người thực hiện</TableHead>
                <TableHead className="text-right">Downtime (giờ)</TableHead>
                <TableHead>Lịch</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((l) => (
                <TableRow key={l.id} className={l.status === "open" ? "bg-destructive/5" : ""}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Wrench className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="font-medium">{l.title}</div>
                    </div>
                    {l.description && <div className="text-xs text-muted-foreground ml-6 mt-0.5 truncate max-w-xs">{l.description}</div>}
                  </TableCell>
                  <TableCell><Badge variant={TYPE_VARIANTS[l.type] ?? "secondary"}>{TYPE_LABELS[l.type] ?? l.type}</Badge></TableCell>
                  <TableCell>
                    {l.machineCode ? <span className="font-mono text-sm">{l.machineCode} {l.machineName ? `— ${l.machineName}` : ""}</span> : null}
                    {l.moldCode ? <span className="font-mono text-sm">{l.moldCode}</span> : null}
                    {!l.machineCode && !l.moldCode ? "—" : null}
                  </TableCell>
                  <TableCell>{l.performedBy || <span className="text-muted-foreground text-sm">Chưa phân công</span>}</TableCell>
                  <TableCell className="text-right font-mono">{l.downtimeHours}h</TableCell>
                  <TableCell className="text-sm">
                    {l.scheduledDate ? <div className="text-muted-foreground">{format(new Date(l.scheduledDate), "dd/MM/yyyy")}</div> : "—"}
                    {l.completedDate ? <div className="text-emerald-600 text-xs">✓ {format(new Date(l.completedDate), "dd/MM/yyyy")}</div> : null}
                  </TableCell>
                  <TableCell><Badge variant={STATUS_VARIANTS[l.status] ?? "secondary"}>{STATUS_LABELS[l.status] ?? l.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(l)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(l.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật bảo trì" : "Tạo lệnh bảo trì mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Loại bảo trì</Label>
                <Select value={form.type} onValueChange={(v) => setF("type", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="preventive">Phòng ngừa</SelectItem>
                    <SelectItem value="breakdown">Sự cố</SelectItem>
                    <SelectItem value="corrective">Khắc phục</SelectItem>
                    <SelectItem value="inspection">Kiểm tra định kỳ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Cần thực hiện</SelectItem>
                    <SelectItem value="in_progress">Đang làm</SelectItem>
                    <SelectItem value="completed">Hoàn thành</SelectItem>
                    <SelectItem value="cancelled">Đã hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Tiêu đề công việc</Label><Input value={form.title} onChange={(e) => setF("title", e.target.value)} placeholder="Bảo dưỡng định kỳ máy M160-01..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Máy</Label>
                <Select value={form.machineId} onValueChange={(v) => setF("machineId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn máy" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {machines?.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Khuôn</Label>
                <Select value={form.moldId} onValueChange={(v) => setF("moldId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn khuôn" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {molds?.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Người thực hiện</Label><Input value={form.performedBy} onChange={(e) => setF("performedBy", e.target.value)} /></div>
              <div><Label>Giờ dừng máy (downtime)</Label><Input type="number" value={form.downtimeHours} onChange={(e) => setF("downtimeHours", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Ngày lên kế hoạch</Label><Input type="date" value={form.scheduledDate} onChange={(e) => setF("scheduledDate", e.target.value)} /></div>
              <div><Label>Ngày hoàn thành</Label><Input type="date" value={form.completedDate} onChange={(e) => setF("completedDate", e.target.value)} /></div>
            </div>
            <div><Label>Mô tả chi tiết</Label><Textarea value={form.description} onChange={(e) => setF("description", e.target.value)} rows={3} /></div>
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
