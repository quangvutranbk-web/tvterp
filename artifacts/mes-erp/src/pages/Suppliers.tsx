import { useState } from "react";
import {
  useListSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier,
  getListSuppliersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, Building2, Phone, Mail, MapPin } from "lucide-react";

type SupForm = {
  code: string; name: string; contact: string; phone: string;
  email: string; address: string; taxCode: string; paymentTerms: string;
  creditLimit: string; notes: string;
};
const empty: SupForm = { code: "", name: "", contact: "", phone: "", email: "", address: "", taxCode: "", paymentTerms: "Net 30", creditLimit: "", notes: "" };

export function Suppliers() {
  const qc = useQueryClient();
  const { data: suppliers, isLoading } = useListSuppliers();
  const createMut = useCreateSupplier();
  const updateMut = useUpdateSupplier();
  const deleteMut = useDeleteSupplier();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<SupForm>(empty);
  const [search, setSearch] = useState("");
  const setF = (k: keyof SupForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(empty); setOpen(true); };
  const openEdit = (s: any) => {
    setEditId(s.id);
    setForm({ code: s.code, name: s.name, contact: s.contact ?? "", phone: s.phone ?? "", email: s.email ?? "", address: s.address ?? "", taxCode: s.taxCode ?? "", paymentTerms: s.paymentTerms ?? "Net 30", creditLimit: s.creditLimit != null ? String(s.creditLimit) : "", notes: s.notes ?? "" });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.name) return;
    const payload = { code: form.code, name: form.name, contact: form.contact || null, phone: form.phone || null, email: form.email || null, address: form.address || null, taxCode: form.taxCode || null, paymentTerms: form.paymentTerms || null, creditLimit: form.creditLimit ? Number(form.creditLimit) : null, notes: form.notes || null };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa nhà cung cấp này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListSuppliersQueryKey() });
  };

  const filtered = suppliers?.filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.code.toLowerCase().includes(search.toLowerCase())) ?? [];

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Nhà Cung Cấp</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm NCC</Button>
      </div>

      <div className="flex items-center gap-3">
        <Input placeholder="Tìm kiếm tên hoặc mã NCC..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        <span className="text-sm text-muted-foreground">{filtered.length} nhà cung cấp</span>
      </div>

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã NCC</TableHead>
                <TableHead>Tên công ty</TableHead>
                <TableHead>Liên hệ</TableHead>
                <TableHead>Điều khoản TT</TableHead>
                <TableHead className="text-right">Hạn mức TN</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-mono font-semibold">{s.code}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div>
                        <div className="font-medium">{s.name}</div>
                        {s.address && <div className="text-xs text-muted-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{s.address}</div>}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {s.contact && <div className="font-medium">{s.contact}</div>}
                    {s.phone && <div className="text-sm text-muted-foreground flex items-center gap-1"><Phone className="h-3 w-3" />{s.phone}</div>}
                    {s.email && <div className="text-sm text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" />{s.email}</div>}
                  </TableCell>
                  <TableCell><Badge variant="outline">{s.paymentTerms ?? "—"}</Badge></TableCell>
                  <TableCell className="text-right font-mono">{s.creditLimit != null ? Number(s.creditLimit).toLocaleString("vi-VN") + " ₫" : "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(s.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật NCC" : "Thêm nhà cung cấp mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã NCC</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="NCC00X" /></div>
              <div><Label>Mã số thuế</Label><Input value={form.taxCode} onChange={(e) => setF("taxCode", e.target.value)} /></div>
            </div>
            <div><Label>Tên công ty</Label><Input value={form.name} onChange={(e) => setF("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Người liên hệ</Label><Input value={form.contact} onChange={(e) => setF("contact", e.target.value)} /></div>
              <div><Label>Điện thoại</Label><Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setF("email", e.target.value)} /></div>
              <div><Label>Điều khoản thanh toán</Label><Input value={form.paymentTerms} onChange={(e) => setF("paymentTerms", e.target.value)} placeholder="Net 30" /></div>
            </div>
            <div><Label>Địa chỉ</Label><Input value={form.address} onChange={(e) => setF("address", e.target.value)} /></div>
            <div><Label>Hạn mức tín dụng (VNĐ)</Label><Input type="number" value={form.creditLimit} onChange={(e) => setF("creditLimit", e.target.value)} /></div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>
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
