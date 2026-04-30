import { useState } from "react";
import {
  useListCustomers, useCreateCustomer, useUpdateCustomer, useDeleteCustomer,
  getListCustomersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Plus, Edit2, Trash2, Search, Users } from "lucide-react";
import { toast } from "sonner";

type CForm = { code: string; name: string; contact: string; phone: string; email: string; address: string; isActive: boolean };
const empty: CForm = { code: "", name: "", contact: "", phone: "", email: "", address: "", isActive: true };

export function Customers() {
  const qc = useQueryClient();
  const { data: customers, isLoading } = useListCustomers();
  const createMut = useCreateCustomer();
  const updateMut = useUpdateCustomer();
  const deleteMut = useDeleteCustomer();

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<CForm>(empty);
  const [saving, setSaving] = useState(false);
  const setF = (k: keyof CForm, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const filtered = (customers ?? []).filter(
    (c) => c.code.toLowerCase().includes(search.toLowerCase()) || c.name.toLowerCase().includes(search.toLowerCase()),
  );

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (c: any) => {
    setEditId(c.id);
    setForm({ code: c.code, name: c.name, contact: c.contact ?? "", phone: c.phone ?? "", email: c.email ?? "", address: c.address ?? "", isActive: c.isActive ?? true });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) { toast.error("Mã và tên không được để trống"); return; }
    setSaving(true);
    try {
      const payload = { code: form.code, name: form.name, contact: form.contact || null, phone: form.phone || null, email: form.email || null, address: form.address || null };
      if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
      else await createMut.mutateAsync({ data: payload as any });
      await qc.invalidateQueries({ queryKey: getListCustomersQueryKey() });
      setOpen(false);
      toast.success(editId ? "Đã cập nhật khách hàng" : "Đã thêm khách hàng mới");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa khách hàng này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListCustomersQueryKey() });
    toast.success("Đã xóa");
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <Users className="h-4 w-4" />
        <span>Dữ liệu gốc / Khách hàng</span>
      </div>

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Khách Hàng</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm khách hàng</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Danh sách khách hàng ({filtered.length})</CardTitle>
            <div className="relative w-60">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input className="pl-8" placeholder="Tìm mã, tên..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã KH</TableHead>
                <TableHead>Tên khách hàng</TableHead>
                <TableHead>Liên hệ</TableHead>
                <TableHead>Điện thoại</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Địa chỉ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono font-medium">{c.code}</TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground">{c.contact ?? "—"}</TableCell>
                  <TableCell>{c.phone ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{c.email ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">{c.address ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={(c as any).isActive !== false ? "default" : "secondary"}>
                      {(c as any).isActive !== false ? "Đang giao dịch" : "Ngừng"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-1 justify-end">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(c)}><Edit2 className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(c.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Không có khách hàng nào</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editId ? "Sửa khách hàng" : "Thêm khách hàng mới"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Mã khách hàng <span className="text-red-500">*</span></Label>
                <Input value={form.code} onChange={(e) => setF("code", e.target.value.toUpperCase())} placeholder="KH-001" disabled={editId !== null} />
              </div>
              <div className="space-y-1.5">
                <Label>Tên khách hàng <span className="text-red-500">*</span></Label>
                <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Tên công ty hoặc cá nhân" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Người liên hệ</Label>
                <Input value={form.contact} onChange={(e) => setF("contact", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Điện thoại</Label>
                <Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setF("email", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Địa chỉ</Label>
              <Input value={form.address} onChange={(e) => setF("address", e.target.value)} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setF("isActive", v)} id="isActive" />
              <Label htmlFor="isActive">Đang giao dịch</Label>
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
