import { useState } from "react";
import {
  useListDepartments, useCreateDepartment, useUpdateDepartment, useDeleteDepartment,
  useListEmployees,
  getListDepartmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Building2, Plus, Pencil, Trash2 } from "lucide-react";
import type { DepartmentRow } from "@workspace/api-client-react";

type Dept = DepartmentRow;
type Form = { code: string; name: string; managerId: string; description: string };
const NONE = "__none__";
const empty = (): Form => ({ code: "", name: "", managerId: NONE, description: "" });

export function HRDepartments() {
  const qc = useQueryClient();
  const { data: depts = [], isLoading } = useListDepartments();
  const { data: employees = [] } = useListEmployees();
  const createMut = useCreateDepartment();
  const updateMut = useUpdateDepartment();
  const deleteMut = useDeleteDepartment();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Dept | null>(null);
  const [form, setForm] = useState<Form>(empty());
  const [search, setSearch] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListDepartmentsQueryKey() });
  const setF = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (d: Dept) => {
    setEditing(d);
    setForm({ code: d.code, name: d.name, managerId: d.managerId ? String(d.managerId) : NONE, description: d.description ?? "" });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      code: form.code,
      name: form.name,
      managerId: form.managerId && form.managerId !== NONE ? parseInt(form.managerId) : null,
      description: form.description || null,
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
    if (!confirm("Xóa phòng ban này?")) return;
    await deleteMut.mutateAsync({ id });
    await invalidate();
  };

  const filtered = depts.filter(
    (d) => d.name.toLowerCase().includes(search.toLowerCase()) || d.code.toLowerCase().includes(search.toLowerCase()),
  );

  const managerName = (id: number | null | undefined) => {
    if (!id) return "—";
    return employees.find((e) => e.id === id)?.fullName ?? "—";
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Building2 className="w-6 h-6 text-indigo-600" />
          <h1 className="text-2xl font-bold">Phòng ban</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Thêm phòng ban
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Danh sách phòng ban ({filtered.length})</CardTitle>
          <Input
            placeholder="Tìm theo mã hoặc tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tên phòng ban</TableHead>
                <TableHead>Trưởng phòng</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-sm">{d.code}</TableCell>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell>{managerName(d.managerId)}</TableCell>
                  <TableCell className="text-muted-foreground text-sm">{d.description ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(d)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(d.id)}>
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa phòng ban" : "Thêm phòng ban"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Mã phòng ban *</Label>
                <Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="PB01" />
              </div>
              <div>
                <Label>Tên phòng ban *</Label>
                <Input value={form.name} onChange={(e) => setF("name", e.target.value)} />
              </div>
            </div>
            <div>
              <Label>Trưởng phòng</Label>
              <Select value={form.managerId} onValueChange={(v) => setF("managerId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn trưởng phòng" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>— Không —</SelectItem>
                  {employees.map((e) => (
                    <SelectItem key={e.id} value={String(e.id)}>{e.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mô tả</Label>
              <Input value={form.description} onChange={(e) => setF("description", e.target.value)} />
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
