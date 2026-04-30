import { useState } from "react";
import {
  useListTaskAssignments, useCreateTaskAssignment, useUpdateTaskAssignment, useDeleteTaskAssignment,
  useListEmployees,
  getListTaskAssignmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ClipboardList, Plus, Pencil, Trash2 } from "lucide-react";
import type { TaskAssignmentRow } from "@workspace/api-client-react";

type Task = TaskAssignmentRow;
type Form = {
  employeeId: string; taskName: string; moduleRelated: string;
  responsibility: string; startDate: string; dueDate: string; status: string;
};
const empty = (): Form => ({
  employeeId: "", taskName: "", moduleRelated: "", responsibility: "", startDate: "", dueDate: "", status: "pending",
});

const STATUS_OPTIONS = [
  { value: "pending", label: "Chờ thực hiện" },
  { value: "in_progress", label: "Đang thực hiện" },
  { value: "done", label: "Hoàn thành" },
  { value: "cancelled", label: "Đã hủy" },
];

const statusBadge = (s: string) => {
  if (s === "done") return <Badge className="bg-green-100 text-green-800">Hoàn thành</Badge>;
  if (s === "in_progress") return <Badge className="bg-blue-100 text-blue-800">Đang thực hiện</Badge>;
  if (s === "cancelled") return <Badge variant="secondary">Đã hủy</Badge>;
  return <Badge variant="outline">Chờ thực hiện</Badge>;
};

export function TaskAssignments() {
  const qc = useQueryClient();
  const { data: tasks = [], isLoading } = useListTaskAssignments();
  const { data: employees = [] } = useListEmployees();
  const createMut = useCreateTaskAssignment();
  const updateMut = useUpdateTaskAssignment();
  const deleteMut = useDeleteTaskAssignment();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<Form>(empty());
  const [search, setSearch] = useState("");
  const [filterEmp, setFilterEmp] = useState("__all__");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListTaskAssignmentsQueryKey() });
  const setF = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (t: Task) => {
    setEditing(t);
    setForm({
      employeeId: String(t.employeeId),
      taskName: t.taskName,
      moduleRelated: t.moduleRelated ?? "",
      responsibility: t.responsibility ?? "",
      startDate: t.startDate ? new Date(t.startDate).toISOString().split("T")[0] : "",
      dueDate: t.dueDate ? new Date(t.dueDate).toISOString().split("T")[0] : "",
      status: t.status,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      employeeId: parseInt(form.employeeId),
      taskName: form.taskName,
      moduleRelated: form.moduleRelated || null,
      responsibility: form.responsibility || null,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
      status: form.status,
    };
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: payload });
    } else {
      await createMut.mutateAsync({ data: payload });
    }
    await invalidate();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa phân công này?")) return;
    await deleteMut.mutateAsync({ id });
    await invalidate();
  };

  const empName = (id: number) =>
    employees.find((e) => e.id === id)?.fullName ?? `NV#${id}`;

  let filtered = tasks.filter(
    (t) => t.taskName.toLowerCase().includes(search.toLowerCase()),
  );
  if (filterEmp !== "__all__") filtered = filtered.filter((t) => String(t.employeeId) === filterEmp);

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-6 h-6 text-orange-600" />
          <h1 className="text-2xl font-bold">Phân công công việc</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Thêm phân công
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Danh sách phân công ({filtered.length})</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Input
              placeholder="Tìm theo tên công việc..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select value={filterEmp} onValueChange={setFilterEmp}>
              <SelectTrigger className="w-52">
                <SelectValue placeholder="Lọc nhân viên" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả nhân viên</SelectItem>
                {employees.map((e) => (
                  <SelectItem key={e.id} value={String(e.id)}>{e.fullName}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nhân viên</TableHead>
                <TableHead>Công việc</TableHead>
                <TableHead>Phân hệ</TableHead>
                <TableHead>Trách nhiệm</TableHead>
                <TableHead>Ngày bắt đầu</TableHead>
                <TableHead>Hạn hoàn thành</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{empName(t.employeeId)}</TableCell>
                  <TableCell>{t.taskName}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{t.moduleRelated ?? "—"}</TableCell>
                  <TableCell className="text-sm max-w-[160px] truncate">{t.responsibility ?? "—"}</TableCell>
                  <TableCell>
                    {t.startDate ? new Date(t.startDate).toLocaleDateString("vi-VN") : "—"}
                  </TableCell>
                  <TableCell>
                    {t.dueDate ? new Date(t.dueDate).toLocaleDateString("vi-VN") : "—"}
                  </TableCell>
                  <TableCell>{statusBadge(t.status)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(t)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(t.id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa phân công" : "Thêm phân công"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nhân viên *</Label>
              <Select value={form.employeeId} onValueChange={(v) => setF("employeeId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn nhân viên" /></SelectTrigger>
                <SelectContent>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>{e.fullName} ({e.employeeCode})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tên công việc *</Label>
              <Input value={form.taskName} onChange={(e) => setF("taskName", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Phân hệ liên quan</Label>
                <Input value={form.moduleRelated} onChange={(e) => setF("moduleRelated", e.target.value)} placeholder="VD: Kho, Sản xuất..." />
              </div>
              <div>
                <Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Trách nhiệm cụ thể</Label>
              <Input value={form.responsibility} onChange={(e) => setF("responsibility", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Ngày bắt đầu</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setF("startDate", e.target.value)} />
              </div>
              <div>
                <Label>Hạn hoàn thành</Label>
                <Input type="date" value={form.dueDate} onChange={(e) => setF("dueDate", e.target.value)} />
              </div>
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
