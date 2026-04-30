import { useState } from "react";
import {
  useListEmployees, useCreateEmployee, useUpdateEmployee, useDeleteEmployee,
  useListDepartments, useListPositions,
  getListEmployeesQueryKey,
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
import { UserCheck, Plus, Pencil, Trash2 } from "lucide-react";
import type { EmployeeRow } from "@workspace/api-client-react";

type Emp = EmployeeRow;
type Form = {
  employeeCode: string; fullName: string; departmentId: string; positionId: string;
  jobTitle: string; phone: string; email: string;
  startDate: string; status: string; taskDescription: string;
};
const NONE = "__none__";
const empty = (): Form => ({
  employeeCode: "", fullName: "", departmentId: NONE, positionId: NONE,
  jobTitle: "", phone: "", email: "", startDate: "", status: "active", taskDescription: "",
});

export function HREmployees() {
  const qc = useQueryClient();
  const { data: employees = [], isLoading } = useListEmployees();
  const { data: departments = [] } = useListDepartments();
  const { data: positions = [] } = useListPositions();
  const createMut = useCreateEmployee();
  const updateMut = useUpdateEmployee();
  const deleteMut = useDeleteEmployee();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Emp | null>(null);
  const [form, setForm] = useState<Form>(empty());
  const [search, setSearch] = useState("");
  const [filterDept, setFilterDept] = useState("__all__");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListEmployeesQueryKey() });
  const setF = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (e: Emp) => {
    setEditing(e);
    setForm({
      employeeCode: e.employeeCode,
      fullName: e.fullName,
      departmentId: e.departmentId ? String(e.departmentId) : NONE,
      positionId: e.positionId ? String(e.positionId) : NONE,
      jobTitle: e.jobTitle ?? "",
      phone: e.phone ?? "",
      email: e.email ?? "",
      startDate: e.startDate ? new Date(e.startDate).toISOString().split("T")[0] : "",
      status: e.status,
      taskDescription: e.taskDescription ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      employeeCode: form.employeeCode,
      fullName: form.fullName,
      departmentId: form.departmentId && form.departmentId !== NONE ? parseInt(form.departmentId) : null,
      positionId: form.positionId && form.positionId !== NONE ? parseInt(form.positionId) : null,
      jobTitle: form.jobTitle || null,
      phone: form.phone || null,
      email: form.email || null,
      startDate: form.startDate ? new Date(form.startDate).toISOString() : null,
      status: form.status,
      taskDescription: form.taskDescription || null,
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
    if (!confirm("Xóa nhân viên này?")) return;
    await deleteMut.mutateAsync({ id });
    await invalidate();
  };

  const deptName = (id: number | null | undefined) =>
    id ? (departments.find((d) => d.id === id)?.name ?? "—") : "—";
  const posName = (id: number | null | undefined) =>
    id ? (positions.find((p) => p.id === id)?.title ?? "—") : "—";

  let filtered = employees.filter(
    (e) =>
      e.fullName.toLowerCase().includes(search.toLowerCase()) ||
      e.employeeCode.toLowerCase().includes(search.toLowerCase()),
  );
  if (filterDept !== "__all__") filtered = filtered.filter((e) => String(e.departmentId) === filterDept);

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UserCheck className="w-6 h-6 text-green-600" />
          <h1 className="text-2xl font-bold">Nhân viên</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Thêm nhân viên
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Danh sách nhân viên ({filtered.length})</CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Input
              placeholder="Tìm theo tên hoặc mã nhân viên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="max-w-xs"
            />
            <Select value={filterDept} onValueChange={setFilterDept}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Lọc phòng ban" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả phòng ban</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã NV</TableHead>
                <TableHead>Họ tên</TableHead>
                <TableHead>Phòng ban</TableHead>
                <TableHead>Chức vụ</TableHead>
                <TableHead>Điện thoại</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Ngày vào</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="font-mono text-sm">{e.employeeCode}</TableCell>
                  <TableCell className="font-medium">{e.fullName}</TableCell>
                  <TableCell>{deptName(e.departmentId)}</TableCell>
                  <TableCell>{posName(e.positionId)}</TableCell>
                  <TableCell>{e.phone ?? "—"}</TableCell>
                  <TableCell>{e.email ?? "—"}</TableCell>
                  <TableCell>
                    {e.startDate ? new Date(e.startDate).toLocaleDateString("vi-VN") : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant={e.status === "active" ? "default" : "secondary"}>
                      {e.status === "active" ? "Đang làm" : "Nghỉ việc"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(e)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(e.id)}>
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
            <DialogTitle>{editing ? "Sửa nhân viên" : "Thêm nhân viên"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Mã nhân viên *</Label>
                <Input value={form.employeeCode} onChange={(e) => setF("employeeCode", e.target.value)} placeholder="NV001" />
              </div>
              <div>
                <Label>Họ tên *</Label>
                <Input value={form.fullName} onChange={(e) => setF("fullName", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Phòng ban</Label>
                <Select value={form.departmentId} onValueChange={(v) => setF("departmentId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn phòng ban" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Chức vụ</Label>
                <Select value={form.positionId} onValueChange={(v) => setF("positionId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn chức vụ" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {positions.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Điện thoại</Label>
                <Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={form.email} onChange={(e) => setF("email", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Ngày vào làm</Label>
                <Input type="date" value={form.startDate} onChange={(e) => setF("startDate", e.target.value)} />
              </div>
              <div>
                <Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Đang làm việc</SelectItem>
                    <SelectItem value="inactive">Đã nghỉ việc</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Mô tả công việc</Label>
              <Input value={form.taskDescription} onChange={(e) => setF("taskDescription", e.target.value)} />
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
