import { useState } from "react";
import {
  useListWarehouses, useCreateWarehouse, useUpdateWarehouse, useDeleteWarehouse,
  getListWarehousesQueryKey,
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
import { Switch } from "@/components/ui/switch";
import { Plus, Edit2, Trash2, Warehouse, Search } from "lucide-react";
import { toast } from "sonner";

const WAREHOUSE_TYPES = [
  { value: "material", label: "Nguyên vật liệu" },
  { value: "finished_goods", label: "Thành phẩm" },
  { value: "wip", label: "Bán thành phẩm" },
  { value: "scrap", label: "Phế liệu" },
  { value: "other", label: "Khác" },
];
const typeLabel = (v: string) => WAREHOUSE_TYPES.find((t) => t.value === v)?.label ?? v;

type WForm = { code: string; name: string; location: string; type: string; isActive: boolean };
const empty: WForm = { code: "", name: "", location: "", type: "material", isActive: true };

export function MasterWarehouses() {
  const qc = useQueryClient();
  const { data: warehouses, isLoading } = useListWarehouses();
  const createMut = useCreateWarehouse();
  const updateMut = useUpdateWarehouse();
  const deleteMut = useDeleteWarehouse();

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<WForm>(empty);
  const [saving, setSaving] = useState(false);
  const setF = (k: keyof WForm, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const filtered = (warehouses ?? []).filter(
    (w) => w.code.toLowerCase().includes(search.toLowerCase()) || w.name.toLowerCase().includes(search.toLowerCase()),
  );

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (w: any) => {
    setEditId(w.id);
    setForm({ code: w.code, name: w.name, location: w.location ?? "", type: w.type, isActive: w.isActive });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { toast.error("Mã và tên không được để trống"); return; }
    setSaving(true);
    try {
      const payload = { code: form.code, name: form.name, location: form.location || null, type: form.type, isActive: form.isActive };
      if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
      else await createMut.mutateAsync({ data: payload as any });
      await qc.invalidateQueries({ queryKey: getListWarehousesQueryKey() });
      setOpen(false);
      toast.success(editId ? "Đã cập nhật kho" : "Đã thêm kho mới");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa kho này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListWarehousesQueryKey() });
    toast.success("Đã xóa kho");
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-1">
        <Warehouse className="h-5 w-5 text-muted-foreground" />
        <span className="text-sm text-muted-foreground">Dữ liệu gốc / Kho hàng</span>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Kho Hàng</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm kho</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Danh sách kho ({filtered.length})</CardTitle>
            <div className="relative w-60">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8" placeholder="Tìm kiếm..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã kho</TableHead>
                <TableHead>Tên kho</TableHead>
                <TableHead>Loại kho</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-mono font-medium">{w.code}</TableCell>
                  <TableCell className="font-medium">{w.name}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{typeLabel(w.type)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{w.location ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={w.isActive ? "default" : "secondary"}>
                      {w.isActive ? "Đang dùng" : "Ngừng dùng"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(w)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(w.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">Không có kho nào</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Sửa kho" : "Thêm kho mới"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Mã kho <span className="text-red-500">*</span></Label>
              <Input value={form.code} onChange={(e) => setF("code", e.target.value.toUpperCase())} placeholder="KHO-NVL" disabled={editId !== null} />
            </div>
            <div className="space-y-1.5">
              <Label>Tên kho <span className="text-red-500">*</span></Label>
              <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Kho nguyên vật liệu" />
            </div>
            <div className="space-y-1.5">
              <Label>Loại kho</Label>
              <Select value={form.type} onValueChange={(v) => setF("type", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {WAREHOUSE_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Vị trí</Label>
              <Input value={form.location} onChange={(e) => setF("location", e.target.value)} placeholder="Tòa A - Tầng trệt" />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setF("isActive", v)} id="isActive" />
              <Label htmlFor="isActive">Đang sử dụng</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Đang lưu..." : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
