import { useState } from "react";
import {
  useListWorkers, useCreateWorker, useUpdateWorker, useDeleteWorker,
  getListWorkersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";

type WorkerForm = { code: string; fullName: string; shift: string; role: string; phone: string; active: boolean };
const empty: WorkerForm = { code: "", fullName: "", shift: "A", role: "Vận hành máy", phone: "", active: true };

export function Workers() {
  const qc = useQueryClient();
  const { data: workers, isLoading } = useListWorkers();
  const createMut = useCreateWorker();
  const updateMut = useUpdateWorker();
  const deleteMut = useDeleteWorker();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<WorkerForm>(empty);
  const setF = (k: keyof WorkerForm, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (w: any) => {
    setEditId(w.id);
    setForm({ code: w.code, fullName: w.fullName, shift: w.shift, role: w.role ?? "", phone: w.phone ?? "", active: w.active });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.fullName) return;
    const payload = { code: form.code, fullName: form.fullName, shift: form.shift, role: form.role || null, phone: form.phone || null, active: form.active };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListWorkersQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa nhân sự này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListWorkersQueryKey() });
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Nhân Sự & Công Nhân</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm nhân sự</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách nhân sự ({workers?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã NV</TableHead>
                <TableHead>Họ tên</TableHead>
                <TableHead>Ca</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>SĐT</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workers?.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-mono">{w.code}</TableCell>
                  <TableCell className="font-medium">{w.fullName}</TableCell>
                  <TableCell><Badge variant="outline">Ca {w.shift}</Badge></TableCell>
                  <TableCell>{w.role || "—"}</TableCell>
                  <TableCell>{w.phone || "—"}</TableCell>
                  <TableCell><Badge variant={w.active ? "default" : "secondary"}>{w.active ? "Đang làm" : "Đã nghỉ"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(w)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(w.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!workers || workers.length === 0) && (
                <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Cập nhật nhân sự" : "Thêm nhân sự mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Mã NV</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="NV001" /></div>
              <div><Label>Ca làm việc</Label>
                <Select value={form.shift} onValueChange={(v) => setF("shift", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A">Ca A (6h–14h)</SelectItem>
                    <SelectItem value="B">Ca B (14h–22h)</SelectItem>
                    <SelectItem value="C">Ca C (22h–6h)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Họ tên</Label><Input value={form.fullName} onChange={(e) => setF("fullName", e.target.value)} /></div>
            <div><Label>Vai trò</Label>
              <Select value={form.role} onValueChange={(v) => setF("role", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["Vận hành máy","Kiểm tra chất lượng","Thợ khuôn","Kho","Tổ trưởng"].map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div><Label>Số điện thoại</Label><Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} /></div>
            <div><Label>Trạng thái</Label>
              <Select value={form.active ? "active" : "inactive"} onValueChange={(v) => setF("active", v === "active")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Đang làm việc</SelectItem>
                  <SelectItem value="inactive">Đã nghỉ</SelectItem>
                </SelectContent>
              </Select>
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