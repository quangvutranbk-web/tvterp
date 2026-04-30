import { useState } from "react";
import {
  useListProducts,
  useListProductVersions,
  useCreateProductVersion,
  useUpdateProductVersion,
  useDeleteProductVersion,
  getListProductVersionsQueryKey,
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
import { Plus, Edit2, Trash2, GitBranch, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

const STATUS_OPTIONS = [
  { value: "draft", label: "Bản nháp" },
  { value: "approved", label: "Đã duyệt" },
  { value: "active", label: "Đang hiệu lực" },
  { value: "obsolete", label: "Lỗi thời" },
];
const statusVariant = (s: string) =>
  s === "active" ? "default" : s === "approved" ? "secondary" : s === "draft" ? "outline" : "destructive";

type VForm = {
  productName: string; customerProductCode: string; specification: string;
  unitPrice: string; packingStandard: string; effectiveFrom: string;
  effectiveTo: string; changeReason: string; approvedBy: string; status: string;
};
const emptyForm = (productName?: string): VForm => ({
  productName: productName ?? "", customerProductCode: "", specification: "",
  unitPrice: "0", packingStandard: "", effectiveFrom: new Date().toISOString().split("T")[0],
  effectiveTo: "", changeReason: "", approvedBy: "", status: "draft",
});

export function MasterProductVersions() {
  const qc = useQueryClient();
  const { data: products, isLoading: loadingProducts } = useListProducts();

  const [productId, setProductId] = useState<number | null>(null);
  const selectedProduct = products?.find((p) => p.id === productId);

  const { data: versions, isLoading: loadingVersions } = useListProductVersions(productId ?? 0);

  const createMut = useCreateProductVersion();
  const updateMut = useUpdateProductVersion();
  const deleteMut = useDeleteProductVersion();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<VForm>(emptyForm());
  const [saving, setSaving] = useState(false);
  const setF = (k: keyof VForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm(selectedProduct?.name));
    setOpen(true);
  };
  const openEdit = (v: any) => {
    setEditId(v.id);
    setForm({
      productName: v.productName,
      customerProductCode: v.customerProductCode ?? "",
      specification: v.specification ?? "",
      unitPrice: String(v.unitPrice ?? 0),
      packingStandard: v.packingStandard ?? "",
      effectiveFrom: v.effectiveFrom ?? "",
      effectiveTo: v.effectiveTo ?? "",
      changeReason: v.changeReason ?? "",
      approvedBy: v.approvedBy ?? "",
      status: v.status,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.productName || !form.effectiveFrom) { toast.error("Tên sản phẩm và ngày hiệu lực là bắt buộc"); return; }
    if (!productId) return;
    setSaving(true);
    try {
      const payload = {
        productName: form.productName,
        customerProductCode: form.customerProductCode || null,
        specification: form.specification || null,
        unitPrice: parseFloat(form.unitPrice) || 0,
        packingStandard: form.packingStandard || null,
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || null,
        changeReason: form.changeReason || null,
        approvedBy: form.approvedBy || null,
        status: form.status,
      };
      if (editId !== null) await updateMut.mutateAsync({ productId, id: editId, data: payload as any });
      else await createMut.mutateAsync({ productId, data: payload as any });
      await qc.invalidateQueries({ queryKey: getListProductVersionsQueryKey(productId) });
      setOpen(false);
      toast.success(editId ? "Đã cập nhật phiên bản" : "Đã thêm phiên bản mới");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!productId || !confirm("Xóa phiên bản này?")) return;
    await deleteMut.mutateAsync({ productId, id });
    await qc.invalidateQueries({ queryKey: getListProductVersionsQueryKey(productId) });
    toast.success("Đã xóa phiên bản");
  };

  if (loadingProducts) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
        <GitBranch className="h-4 w-4" />
        <span>Dữ liệu gốc / Phiên bản sản phẩm</span>
      </div>
      <h2 className="text-2xl font-bold tracking-tight">Phiên Bản Sản Phẩm</h2>

      <Card>
        <CardHeader><CardTitle>Chọn sản phẩm</CardTitle></CardHeader>
        <CardContent>
          <div className="max-w-md">
            <Select
              value={productId !== null ? String(productId) : "__none__"}
              onValueChange={(v) => setProductId(v === "__none__" ? null : Number(v))}
            >
              <SelectTrigger>
                <SelectValue placeholder="— Chọn sản phẩm —" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— Chọn sản phẩm —</SelectItem>
                {products?.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.sku} – {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {productId !== null && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <span>{selectedProduct?.sku}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  <span>{selectedProduct?.name}</span>
                </CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  {versions?.length ?? 0} phiên bản • Giá hiện tại: {Number(selectedProduct?.unitPrice ?? 0).toLocaleString("vi-VN")} ₫
                </p>
              </div>
              <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm phiên bản</Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingVersions ? (
              <div className="py-6 text-center text-muted-foreground">Đang tải...</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ver.</TableHead>
                    <TableHead>Tên sản phẩm</TableHead>
                    <TableHead>Mã KH</TableHead>
                    <TableHead>Đơn giá</TableHead>
                    <TableHead>Hiệu lực từ</TableHead>
                    <TableHead>Đến</TableHead>
                    <TableHead>Lý do thay đổi</TableHead>
                    <TableHead>Trạng thái</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(versions ?? []).map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-mono font-bold text-primary">v{v.version}</TableCell>
                      <TableCell>{v.productName}</TableCell>
                      <TableCell className="text-muted-foreground">{v.customerProductCode ?? "—"}</TableCell>
                      <TableCell className="font-medium">{Number(v.unitPrice).toLocaleString("vi-VN")} ₫</TableCell>
                      <TableCell>{v.effectiveFrom}</TableCell>
                      <TableCell className="text-muted-foreground">{v.effectiveTo ?? "—"}</TableCell>
                      <TableCell className="text-muted-foreground text-sm">{v.changeReason ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusVariant(v.status) as any}>
                          {STATUS_OPTIONS.find((s) => s.value === v.status)?.label ?? v.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-1 justify-end">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(v)}><Edit2 className="h-4 w-4" /></Button>
                          <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => handleDelete(v.id)}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                  {(versions ?? []).length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">Chưa có phiên bản nào</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Sửa phiên bản" : "Thêm phiên bản mới"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 space-y-1.5">
              <Label>Tên sản phẩm (phiên bản này) <span className="text-red-500">*</span></Label>
              <Input value={form.productName} onChange={(e) => setF("productName", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Mã SP phía khách hàng</Label>
              <Input value={form.customerProductCode} onChange={(e) => setF("customerProductCode", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Đơn giá (₫)</Label>
              <Input type="number" value={form.unitPrice} onChange={(e) => setF("unitPrice", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Ngày hiệu lực từ <span className="text-red-500">*</span></Label>
              <Input type="date" value={form.effectiveFrom} onChange={(e) => setF("effectiveFrom", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Ngày hết hiệu lực</Label>
              <Input type="date" value={form.effectiveTo} onChange={(e) => setF("effectiveTo", e.target.value)} />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Quy cách đóng gói</Label>
              <Input value={form.packingStandard} onChange={(e) => setF("packingStandard", e.target.value)} placeholder="VD: 100 cái/thùng" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Thông số kỹ thuật</Label>
              <Input value={form.specification} onChange={(e) => setF("specification", e.target.value)} placeholder="Kích thước, trọng lượng..." />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>Lý do thay đổi</Label>
              <Input value={form.changeReason} onChange={(e) => setF("changeReason", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Người phê duyệt</Label>
              <Input value={form.approvedBy} onChange={(e) => setF("approvedBy", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={saving}>{saving ? "Đang lưu..." : "Lưu phiên bản"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
