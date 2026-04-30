import { useState } from "react";
import {
  useListPurchaseOrders, useCreatePurchaseOrder, useUpdatePurchaseOrder, useDeletePurchaseOrder,
  useListSuppliers, useListMaterials,
  getListPurchaseOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, X, ShoppingCart, PackageCheck, ClipboardList } from "lucide-react";
import { format } from "date-fns";

const STATUS_LABELS: Record<string, string> = { draft: "Nháp", confirmed: "Đã xác nhận", received: "Đã nhận hàng", cancelled: "Đã hủy" };
const STATUS_VARIANTS: Record<string, "default"|"secondary"|"destructive"|"outline"> = { draft: "secondary", confirmed: "default", received: "outline", cancelled: "destructive" };

type ItemForm = { materialId: string; quantity: string; unitPrice: string; notes: string; };
type POForm = { code: string; supplierId: string; status: string; orderDate: string; expectedDate: string; notes: string; items: ItemForm[]; };
const emptyItem: ItemForm = { materialId: "", quantity: "", unitPrice: "", notes: "" };
const emptyForm: POForm = { code: "", supplierId: "", status: "draft", orderDate: new Date().toISOString().split("T")[0], expectedDate: "", notes: "", items: [{ ...emptyItem }] };

export function PurchaseOrders() {
  const qc = useQueryClient();
  const { data: orders, isLoading } = useListPurchaseOrders();
  const { data: suppliers } = useListSuppliers();
  const { data: materials } = useListMaterials();
  const createMut = useCreatePurchaseOrder();
  const updateMut = useUpdatePurchaseOrder();
  const deleteMut = useDeletePurchaseOrder();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<POForm>(emptyForm);
  const [filterStatus, setFilterStatus] = useState("all");
  const setF = (k: keyof POForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm({ ...emptyForm, orderDate: new Date().toISOString().split("T")[0], items: [{ ...emptyItem }] }); setOpen(true); };
  const openEdit = (o: any) => {
    setEditId(o.id);
    setForm({
      code: o.code, supplierId: String(o.supplierId), status: o.status,
      orderDate: o.orderDate.split("T")[0],
      expectedDate: o.expectedDate ? o.expectedDate.split("T")[0] : "",
      notes: o.notes ?? "",
      items: (o.items ?? []).map((i: any) => ({ materialId: String(i.materialId), quantity: String(i.quantity), unitPrice: String(i.unitPrice), notes: i.notes ?? "" })),
    });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.supplierId) return;
    const validItems = form.items.filter((i) => i.materialId && i.quantity);
    const payload = {
      code: form.code, supplierId: Number(form.supplierId), status: form.status,
      orderDate: new Date(form.orderDate).toISOString(),
      expectedDate: form.expectedDate ? new Date(form.expectedDate).toISOString() : null,
      notes: form.notes || null,
      items: validItems.map((i) => ({ materialId: Number(i.materialId), quantity: Number(i.quantity), unitPrice: Number(i.unitPrice), notes: i.notes || null })),
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload as any });
    else await createMut.mutateAsync({ data: payload as any });
    await qc.invalidateQueries({ queryKey: getListPurchaseOrdersQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa đơn đặt hàng này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListPurchaseOrdersQueryKey() });
  };
  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }));
  const removeItem = (i: number) => setForm((f) => ({ ...f, items: f.items.filter((_, j) => j !== i) }));
  const updateItem = (i: number, k: keyof ItemForm, v: string) => setForm((f) => ({ ...f, items: f.items.map((it, j) => j === i ? { ...it, [k]: v } : it) }));

  const totalOrders = orders?.length ?? 0;
  const totalValue = orders?.reduce((a, o) => a + o.totalAmount, 0) ?? 0;
  const pendingCount = orders?.filter((o) => o.status === "confirmed").length ?? 0;
  const filtered = orders?.filter((o) => filterStatus === "all" || o.status === filterStatus) ?? [];

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Đơn Đặt Hàng (PO)</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Tạo PO mới</Button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <ClipboardList className="h-8 w-8 text-primary" />
          <div><div className="text-2xl font-bold">{totalOrders}</div><div className="text-sm text-muted-foreground">Tổng đơn mua</div></div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <ShoppingCart className="h-8 w-8 text-yellow-500" />
          <div><div className="text-2xl font-bold text-yellow-600">{pendingCount}</div><div className="text-sm text-muted-foreground">Chờ nhận hàng</div></div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <PackageCheck className="h-8 w-8 text-emerald-500" />
          <div><div className="text-xl font-bold">{totalValue.toLocaleString("vi-VN")} ₫</div><div className="text-sm text-muted-foreground">Tổng giá trị</div></div>
        </CardContent></Card>
      </div>

      <div className="flex gap-2">
        {["all", "draft", "confirmed", "received", "cancelled"].map((s) => (
          <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(s)}>
            {s === "all" ? "Tất cả" : STATUS_LABELS[s]}
          </Button>
        ))}
      </div>

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã PO</TableHead>
                <TableHead>Nhà cung cấp</TableHead>
                <TableHead>Ngày đặt</TableHead>
                <TableHead>Dự kiến nhận</TableHead>
                <TableHead>Số mặt hàng</TableHead>
                <TableHead className="text-right">Tổng giá trị</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-mono font-semibold">{o.code}</TableCell>
                  <TableCell>{o.supplierName}</TableCell>
                  <TableCell className="text-sm">{format(new Date(o.orderDate), "dd/MM/yyyy")}</TableCell>
                  <TableCell className="text-sm">{o.expectedDate ? format(new Date(o.expectedDate), "dd/MM/yyyy") : "—"}</TableCell>
                  <TableCell className="text-center">{o.items.length}</TableCell>
                  <TableCell className="text-right font-mono">{o.totalAmount.toLocaleString("vi-VN")} ₫</TableCell>
                  <TableCell><Badge variant={STATUS_VARIANTS[o.status] ?? "secondary"}>{STATUS_LABELS[o.status] ?? o.status}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(o)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(o.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật PO" : "Tạo đơn đặt hàng mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã PO</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="PO-2026-000X" /></div>
              <div><Label>Nhà cung cấp</Label>
                <Select value={form.supplierId} onValueChange={(v) => setF("supplierId", v)}>
                  <SelectTrigger><SelectValue placeholder="Chọn NCC" /></SelectTrigger>
                  <SelectContent>{suppliers?.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.code} — {s.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Nháp</SelectItem>
                    <SelectItem value="confirmed">Xác nhận</SelectItem>
                    <SelectItem value="received">Đã nhận</SelectItem>
                    <SelectItem value="cancelled">Hủy</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Ngày đặt hàng</Label><Input type="date" value={form.orderDate} onChange={(e) => setF("orderDate", e.target.value)} /></div>
              <div><Label>Dự kiến nhận hàng</Label><Input type="date" value={form.expectedDate} onChange={(e) => setF("expectedDate", e.target.value)} /></div>
            </div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>

            <div className="border rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold">Mặt hàng đặt mua ({form.items.length})</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="mr-1 h-3 w-3" /> Thêm</Button>
              </div>
              <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-1 text-xs font-medium text-muted-foreground px-1">
                <span>Nguyên liệu</span><span>Số lượng</span><span>Đơn giá (VNĐ)</span><span></span>
              </div>
              {form.items.map((it, i) => (
                <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-center">
                  <Select value={it.materialId} onValueChange={(v) => updateItem(i, "materialId", v)}>
                    <SelectTrigger><SelectValue placeholder="Chọn nguyên liệu" /></SelectTrigger>
                    <SelectContent>{materials?.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name} ({m.unit})</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="number" placeholder="SL" value={it.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} />
                  <Input type="number" placeholder="Giá" value={it.unitPrice} onChange={(e) => updateItem(i, "unitPrice", e.target.value)} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(i)}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              {form.items.filter((i) => i.quantity && i.unitPrice).length > 0 && (
                <div className="text-right text-sm font-semibold pt-1 border-t">
                  Tổng: {form.items.filter((i) => i.quantity && i.unitPrice).reduce((a, i) => a + Number(i.quantity) * Number(i.unitPrice), 0).toLocaleString("vi-VN")} ₫
                </div>
              )}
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
