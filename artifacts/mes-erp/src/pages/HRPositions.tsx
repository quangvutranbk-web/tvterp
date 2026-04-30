import { useState } from "react";
import {
  useListPositions, useCreatePosition, useUpdatePosition, useDeletePosition,
  useListDepartments,
  getListPositionsQueryKey,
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
import { Briefcase, Plus, Pencil, Trash2 } from "lucide-react";
import type { PositionRow } from "@workspace/api-client-react";

type Pos = PositionRow;
type Form = { code: string; title: string; departmentId: string; level: string; description: string };
const NONE = "__none__";
const empty = (): Form => ({ code: "", title: "", departmentId: NONE, level: "1", description: "" });

export function HRPositions() {
  const qc = useQueryClient();
  const { data: positions = [], isLoading } = useListPositions();
  const { data: departments = [] } = useListDepartments();
  const createMut = useCreatePosition();
  const updateMut = useUpdatePosition();
  const deleteMut = useDeletePosition();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Pos | null>(null);
  const [form, setForm] = useState<Form>(empty());
  const [search, setSearch] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListPositionsQueryKey() });
  const setF = (k: keyof Form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (p: Pos) => {
    setEditing(p);
    setForm({
      code: p.code, title: p.title,
      departmentId: p.departmentId ? String(p.departmentId) : NONE,
      level: String(p.level),
      description: p.description ?? "",
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      code: form.code,
      title: form.title,
      departmentId: form.departmentId && form.departmentId !== NONE ? parseInt(form.departmentId) : null,
      level: parseInt(form.level) || 1,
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
    if (!confirm("Xóa chức vụ này?")) return;
    await deleteMut.mutateAsync({ id });
    await invalidate();
  };

  const deptName = (id: number | null | undefined) =>
    id ? (departments.find((d) => d.id === id)?.name ?? "—") : "—";

  const filtered = positions.filter(
    (p) => p.title.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase()),
  );

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Briefcase className="w-6 h-6 text-teal-600" />
          <h1 className="text-2xl font-bold">Chức vụ</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Thêm chức vụ
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Danh sách chức vụ ({filtered.length})</CardTitle>
          <Input
            placeholder="Tìm theo mã hoặc tên chức vụ..."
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
                <TableHead>Tên chức vụ</TableHead>
                <TableHead>Phòng ban</TableHead>
                <TableHead>Cấp độ</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-sm">{p.code}</TableCell>
                  <TableCell className="font-medium">{p.title}</TableCell>
                  <TableCell>{deptName(p.departmentId)}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-xs">
                      Cấp {p.level}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">{p.description ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(p)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => handleDelete(p.id)}>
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
            <DialogTitle>{editing ? "Sửa chức vụ" : "Thêm chức vụ"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Mã chức vụ *</Label>
                <Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="CV01" />
              </div>
              <div>
                <Label>Tên chức vụ *</Label>
                <Input value={form.title} onChange={(e) => setF("title", e.target.value)} />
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
                <Label>Cấp độ</Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={form.level}
                  onChange={(e) => setF("level", e.target.value)}
                />
              </div>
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
