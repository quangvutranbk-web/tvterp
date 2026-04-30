import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit2, Trash2, Search } from "lucide-react";
import { toast } from "sonner";

export type CatalogItem = {
  id: number;
  code: string;
  name: string;
  description?: string | null;
  category?: string | null;
  isActive: boolean;
  createdAt: string;
};

type CatalogForm = {
  code: string;
  name: string;
  description: string;
  category?: string;
  isActive: boolean;
};

type Props = {
  title: string;
  entityName: string;
  items: CatalogItem[] | undefined;
  isLoading: boolean;
  hasCategory?: boolean;
  categoryLabel?: string;
  onCreate: (data: Omit<CatalogForm, "id">) => Promise<void>;
  onUpdate: (id: number, data: Partial<CatalogForm>) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
  queryKey: readonly unknown[];
};

export function MasterCatalogTable({
  title, entityName, items, isLoading,
  hasCategory, categoryLabel,
  onCreate, onUpdate, onDelete, queryKey,
}: Props) {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<CatalogForm>({ code: "", name: "", description: "", category: "", isActive: true });
  const [saving, setSaving] = useState(false);
  const setF = (k: keyof CatalogForm, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const filtered = (items ?? []).filter(
    (x) => x.code.toLowerCase().includes(search.toLowerCase()) || x.name.toLowerCase().includes(search.toLowerCase()),
  );

  const openCreate = () => { setEditId(null); setForm({ code: "", name: "", description: "", category: "", isActive: true }); setOpen(true); };
  const openEdit = (item: CatalogItem) => {
    setEditId(item.id);
    setForm({ code: item.code, name: item.name, description: item.description ?? "", category: item.category ?? "", isActive: item.isActive });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { toast.error("Mã và tên không được để trống"); return; }
    setSaving(true);
    try {
      const payload = { ...form, description: form.description || "", category: form.category || "" };
      if (editId !== null) await onUpdate(editId, payload);
      else await onCreate(payload);
      await qc.invalidateQueries({ queryKey });
      setOpen(false);
      toast.success(editId ? "Đã cập nhật" : "Đã thêm mới");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm(`Xóa ${entityName} này?`)) return;
    await onDelete(id);
    await qc.invalidateQueries({ queryKey });
    toast.success("Đã xóa");
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm mới</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Danh sách ({filtered.length})</CardTitle>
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
                <TableHead>Mã</TableHead>
                <TableHead>Tên</TableHead>
                {hasCategory && <TableHead>{categoryLabel ?? "Phân loại"}</TableHead>}
                <TableHead>Mô tả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-mono font-medium">{item.code}</TableCell>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  {hasCategory && <TableCell>{item.category ?? "—"}</TableCell>}
                  <TableCell className="text-muted-foreground text-sm">{item.description ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={item.isActive ? "default" : "secondary"}>
                      {item.isActive ? "Đang dùng" : "Ngừng dùng"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(item)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={hasCategory ? 6 : 5} className="text-center text-muted-foreground py-8">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editId ? `Sửa ${entityName}` : `Thêm ${entityName}`}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Mã <span className="text-red-500">*</span></Label>
              <Input value={form.code} onChange={(e) => setF("code", e.target.value.toUpperCase())} placeholder="VD: NG-01" disabled={editId !== null} />
            </div>
            <div className="space-y-1.5">
              <Label>Tên <span className="text-red-500">*</span></Label>
              <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Tên đầy đủ" />
            </div>
            {hasCategory && (
              <div className="space-y-1.5">
                <Label>{categoryLabel ?? "Phân loại"}</Label>
                <Input value={form.category} onChange={(e) => setF("category", e.target.value)} placeholder="Nhóm / loại" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Mô tả</Label>
              <Input value={form.description} onChange={(e) => setF("description", e.target.value)} placeholder="Mô tả ngắn..." />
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
