import { useState } from "react";
import {
  useListCustomers,
  useListProducts,
  useListCustomerPriceHistory,
  useCreateCustomerPriceHistory,
  useDeleteCustomerPriceHistory,
  getListCustomerPriceHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Trash2, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { toast } from "sonner";

const APPLY_SCOPE = [
  { value: "from_effective", label: "Từ ngày hiệu lực" },
  { value: "all_orders", label: "Áp dụng tất cả đơn hàng" },
  { value: "new_orders", label: "Chỉ đơn hàng mới" },
];

type PHForm = {
  customerId: string; productId: string; oldPrice: string; newPrice: string;
  effectiveFrom: string; applyScope: string; approvedBy: string; note: string;
};
const emptyForm: PHForm = {
  customerId: "__none__", productId: "__none__", oldPrice: "", newPrice: "",
  effectiveFrom: new Date().toISOString().split("T")[0],
  applyScope: "from_effective", approvedBy: "", note: "",
};

export function MasterPriceHistory() {
  const qc = useQueryClient();
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();

  const [filterCustomer, setFilterCustomer] = useState<string>("__none__");
  const [filterProduct, setFilterProduct] = useState<string>("__none__");

  const { data: history, isLoading } = useListCustomerPriceHistory({
    customerId: filterCustomer !== "__none__" ? Number(filterCustomer) : undefined,
    productId: filterProduct !== "__none__" ? Number(filterProduct) : undefined,
  });

  const createMut = useCreateCustomerPriceHistory();
  const deleteMut = useDeleteCustomerPriceHistory();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<PHForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const setF = (k: keyof PHForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (form.customerId === "__none__" || form.productId === "__none__") { toast.error("Vui lòng chọn khách hàng và sản phẩm"); return; }
    if (!form.newPrice || !form.effectiveFrom) { toast.error("Giá mới và ngày hiệu lực là bắt buộc"); return; }
    setSaving(true);
    try {
      await createMut.mutateAsync({
        data: {
          customerId: Number(form.customerId),
          productId: Number(form.productId),
          oldPrice: form.oldPrice ? parseFloat(form.oldPrice) : null,
          newPrice: parseFloat(form.newPrice),
          effectiveFrom: form.effectiveFrom,
          applyScope: form.applyScope,
          approvedBy: form.approvedBy || null,
          note: form.note || null,
        } as any,
      });
      await qc.invalidateQueries({ queryKey: getListCustomerPriceHistoryQueryKey() });
      setOpen(false);
      setForm(emptyForm);
      toast.success("Đã ghi nhận biến động giá");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa bản ghi giá này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListCustomerPriceHistoryQueryKey() });
    toast.success("Đã xóa");
  };

  const customerName = (id: number) => customers?.find((c) => c.id === id)?.name ?? `KH #${id}`;
  const productName = (id: number) => {
    const p = products?.find((pr) => pr.id === id);
    return p ? `${p.sku} – ${p.name}` : `SP #${id}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <DollarSign className="h-4 w-4" />
        <span>Dữ liệu gốc / Biến động giá khách hàng</span>
      </div>
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Biến Động Giá Khách Hàng</h2>
        <Button onClick={() => { setForm(emptyForm); setOpen(true); }}>
          <Plus className="mr-2 h-4 w-4" /> Ghi nhận biến động giá
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Bộ lọc</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <div className="flex-1 space-y-1.5">
              <Label>Khách hàng</Label>
              <Select value={filterCustomer} onValueChange={setFilterCustomer}>
                <SelectTrigger><SelectValue placeholder="Tất cả khách hàng" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Tất cả khách hàng</SelectItem>
                  {customers?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-1.5">
              <Label>Sản phẩm</Label>
              <Select value={filterProduct} onValueChange={setFilterProduct}>
                <SelectTrigger><SelectValue placeholder="Tất cả sản phẩm" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Tất cả sản phẩm</SelectItem>
                  {products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} – {p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Lịch sử biến động giá ({history?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-6 text-center text-muted-foreground">Đang tải...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Giá cũ</TableHead>
                  <TableHead>Giá mới</TableHead>
                  <TableHead>Chênh lệch</TableHead>
                  <TableHead>Hiệu lực từ</TableHead>
                  <TableHead>Phạm vi áp dụng</TableHead>
                  <TableHead>Người duyệt</TableHead>
                  <TableHead>Ghi chú</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(history ?? []).map((h) => {
                  const diff = Number(h.newPrice) - Number(h.oldPrice ?? h.newPrice);
                  return (
                    <TableRow key={h.id}>
                      <TableCell className="font-medium">{customerName(h.customerId)}</TableCell>
                      <TableCell className="text-sm">{productName(h.productId)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {h.oldPrice != null ? Number(h.oldPrice).toLocaleString("vi-VN") + " ₫" : "—"}
                      </TableCell>
                      <TableCell className="font-medium">{Number(h.newPrice).toLocaleString("vi-VN")} ₫</TableCell>
                      <TableCell>
                        {h.oldPrice != null ? (
                          <span className={`flex items-center gap-1 font-medium ${diff >= 0 ? "text-green-600" : "text-red-600"}`}>
                            {diff >= 0 ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                            {diff > 0 ? "+" : ""}{diff.toLocaleString("vi-VN")} ₫
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell>{h.effectiveFrom}</TableCell>
                      <TableCell className="text-sm">{APPLY_SCOPE.find((s) => s.value === h.applyScope)?.label ?? h.applyScope}</TableCell>
                      <TableCell className="text-muted-foreground">{h.approvedBy ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{h.note ?? "—"}</TableCell>
                      <TableCell className="text-right">
                        <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(h.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {(history ?? []).length === 0 && (
                  <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Chưa có lịch sử biến động giá</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Ghi nhận biến động giá</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label>Khách hàng <span className="text-red-500">*</span></Label>
              <Select value={form.customerId} onValueChange={(v) => setF("customerId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn khách hàng" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Chọn khách hàng —</SelectItem>
                  {customers?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Sản phẩm <span className="text-red-500">*</span></Label>
              <Select value={form.productId} onValueChange={(v) => setF("productId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Chọn sản phẩm —</SelectItem>
                  {products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} – {p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Giá cũ (₫)</Label>
              <Input type="number" value={form.oldPrice} onChange={(e) => setF("oldPrice", e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>Giá mới (₫) <span className="text-red-500">*</span></Label>
              <Input type="number" value={form.newPrice} onChange={(e) => setF("newPrice", e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-1.5">
              <Label>Ngày hiệu lực <span className="text-red-500">*</span></Label>
              <Input type="date" value={form.effectiveFrom} onChange={(e) => setF("effectiveFrom", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Phạm vi áp dụng</Label>
              <Select value={form.applyScope} onValueChange={(v) => setF("applyScope", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {APPLY_SCOPE.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Người phê duyệt</Label>
              <Input value={form.approvedBy} onChange={(e) => setF("approvedBy", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Ghi chú</Label>
              <Input value={form.note} onChange={(e) => setF("note", e.target.value)} />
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
