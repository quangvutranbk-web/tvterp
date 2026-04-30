import { useState } from "react";
import {
  useListMolds, useCreateMold, useUpdateMold, useDeleteMold,
  getListMoldsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Edit2, Trash2 } from "lucide-react";

type MoldForm = { code: string; name: string; cavities: string; maxShots: string; status: string };
const emptyMold: MoldForm = { code: "", name: "", cavities: "4", maxShots: "500000", status: "active" };

export function Molds() {
  const qc = useQueryClient();
  const { data: molds, isLoading } = useListMolds();
  const createMut = useCreateMold();
  const updateMut = useUpdateMold();
  const deleteMut = useDeleteMold();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MoldForm>(emptyMold);
  const setF = (k: keyof MoldForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(emptyMold); setOpen(true); };
  const openEdit = (m: any) => {
    setEditId(m.id);
    setForm({ code: m.code, name: m.name, cavities: String(m.cavities), maxShots: String(m.maxShots), status: m.status });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.name) return;
    const payload = { code: form.code, name: form.name, cavities: Number(form.cavities), maxShots: Number(form.maxShots), status: form.status };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListMoldsQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa khuôn này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMoldsQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Quản Lý Khuôn</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm khuôn mới</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách khuôn ({molds?.length ?? 0})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã khuôn</TableHead>
                <TableHead>Tên khuôn</TableHead>
                <TableHead>Số Cavity</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="w-[30%]">Tuổi thọ (Shots)</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {molds?.map((mold) => {
                const percent = (mold.shotsCount / mold.maxShots) * 100;
                const isCritical = percent > 90;
                return (
                  <TableRow key={mold.id}>
                    <TableCell className="font-mono">{mold.code}</TableCell>
                    <TableCell className="font-medium">{mold.name}</TableCell>
                    <TableCell>{mold.cavities}</TableCell>
                    <TableCell>
                      <Badge variant={
                        mold.status === 'active' ? 'default' : 
                        mold.status === 'maintenance' ? 'destructive' : 'secondary'
                      }>
                        {mold.status === 'active' ? 'Hoạt động' : 
                         mold.status === 'maintenance' ? 'Bảo trì' : mold.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={percent} className={`h-2 ${isCritical ? '[&>div]:bg-destructive' : '[&>div]:bg-primary'}`} />
                        <span className="text-xs font-mono w-24 text-right">
                          {mold.shotsCount.toLocaleString('vi-VN')} / {mold.maxShots.toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(mold)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(mold.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!molds || molds.length === 0) && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Cập nhật khuôn" : "Thêm khuôn mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Mã khuôn</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="KH001" /></div>
              <div><Label>Số cavity</Label><Input type="number" value={form.cavities} onChange={(e) => setF("cavities", e.target.value)} /></div>
            </div>
            <div><Label>Tên khuôn</Label><Input value={form.name} onChange={(e) => setF("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Số shot tối đa</Label><Input type="number" value={form.maxShots} onChange={(e) => setF("maxShots", e.target.value)} /></div>
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Hoạt động</SelectItem>
                    <SelectItem value="maintenance">Bảo trì</SelectItem>
                    <SelectItem value="retired">Hết hạn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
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