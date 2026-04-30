import { useState } from "react";
import {
  useListMaterials, useCreateMaterial, useUpdateMaterial, useDeleteMaterial,
  getListMaterialsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, AlertTriangle } from "lucide-react";

type MatForm = { code: string; name: string; unit: string; unitPrice: string; reorderLevel: string };
const emptyMat: MatForm = { code: "", name: "", unit: "kg", unitPrice: "", reorderLevel: "100" };

export function Materials() {
  const qc = useQueryClient();
  const { data: materials, isLoading } = useListMaterials();
  const createMut = useCreateMaterial();
  const updateMut = useUpdateMaterial();
  const deleteMut = useDeleteMaterial();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MatForm>(emptyMat);
  const setF = (k: keyof MatForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(emptyMat); setOpen(true); };
  const openEdit = (m: any) => {
    setEditId(m.id);
    setForm({ code: m.code, name: m.name, unit: m.unit, unitPrice: String(m.unitPrice ?? ""), reorderLevel: String(m.reorderLevel) });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.name) return;
    const payload = { code: form.code, name: form.name, unit: form.unit, unitPrice: form.unitPrice ? Number(form.unitPrice) : 0, reorderLevel: Number(form.reorderLevel) };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListMaterialsQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa nguyên liệu này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMaterialsQueryKey() });
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  const lowStock = materials?.filter((m) => m.stockQty <= m.reorderLevel).length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Nguyên Liệu</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm nguyên liệu</Button>
      </div>

      {lowStock > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-400 bg-yellow-50 dark:bg-yellow-950 px-4 py-3 text-sm text-yellow-800 dark:text-yellow-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{lowStock} nguyên liệu sắp hết tồn kho dưới mức an toàn.</span>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Danh sách nguyên liệu ({materials?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tên nguyên liệu</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead className="text-right">Tồn kho</TableHead>
                <TableHead className="text-right">Mức an toàn</TableHead>
                <TableHead className="text-right">Đơn giá</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {materials?.map((m) => {
                const low = m.stockQty <= m.reorderLevel;
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono">{m.code}</TableCell>
                    <TableCell className="font-medium">{m.name}</TableCell>
                    <TableCell>{m.unit}</TableCell>
                    <TableCell className="text-right">
                      <span className={low ? "text-destructive font-bold" : ""}>{m.stockQty}</span>
                      {low && <AlertTriangle className="h-3 w-3 inline ml-1 text-destructive" />}
                    </TableCell>
                    <TableCell className="text-right">{m.reorderLevel}</TableCell>
                    <TableCell className="text-right font-mono">{Number(m.unitPrice ?? 0).toLocaleString("vi-VN")} ₫</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(m.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!materials || materials.length === 0) && (
                <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Cập nhật nguyên liệu" : "Thêm nguyên liệu mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Mã nguyên liệu</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="NL00X" /></div>
              <div><Label>Đơn vị</Label><Input value={form.unit} onChange={(e) => setF("unit", e.target.value)} placeholder="kg" /></div>
            </div>
            <div><Label>Tên nguyên liệu</Label><Input value={form.name} onChange={(e) => setF("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Đơn giá (VNĐ/đơn vị)</Label><Input type="number" value={form.unitPrice} onChange={(e) => setF("unitPrice", e.target.value)} /></div>
              <div><Label>Mức an toàn tồn kho</Label><Input type="number" value={form.reorderLevel} onChange={(e) => setF("reorderLevel", e.target.value)} /></div>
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