import { useState } from "react";
import {
  useListProducts,
  useListMaterials,
  useGetProduct,
  useCreateProduct,
  useDeleteProduct,
  useSetProductBom,
  getListProductsQueryKey,
  getGetProductQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, X, FileText } from "lucide-react";

export function Products() {
  const qc = useQueryClient();
  const { data: products, isLoading } = useListProducts();
  const { data: materials } = useListMaterials();
  const createMut = useCreateProduct();
  const deleteMut = useDeleteProduct();

  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("cái");
  const [unitPrice, setUnitPrice] = useState("");
  const [description, setDescription] = useState("");

  const [bomOpen, setBomOpen] = useState(false);
  const [bomProductId, setBomProductId] = useState<number | null>(null);

  const handleCreate = async () => {
    if (!sku || !name) return;
    await createMut.mutateAsync({
      data: {
        sku, name, unit,
        unitPrice: unitPrice ? Number(unitPrice) : 0,
        description: description || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    setSku(""); setName(""); setUnit("cái"); setUnitPrice(""); setDescription("");
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa sản phẩm này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Sản phẩm</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Thêm sản phẩm</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Sản phẩm mới</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-2">
              <div><Label>Mã SKU</Label><Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SP00X" /></div>
              <div><Label>Tên</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Đơn vị</Label><Input value={unit} onChange={(e) => setUnit(e.target.value)} /></div>
                <div><Label>Đơn giá</Label><Input type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} /></div>
              </div>
              <div><Label>Mô tả</Label><Input value={description} onChange={(e) => setDescription(e.target.value)} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button onClick={handleCreate} disabled={createMut.isPending}>Lưu</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách sản phẩm</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Tên</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead className="text-right">Đơn giá</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products?.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono">{p.sku}</TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.unit}</TableCell>
                  <TableCell className="text-right font-mono">{Number(p.unitPrice).toLocaleString("vi-VN")} ₫</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setBomProductId(p.id); setBomOpen(true); }}><FileText className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!products || products.length === 0) && (
                <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {bomProductId !== null && (
        <BomDialog open={bomOpen} onOpenChange={setBomOpen} productId={bomProductId} materials={materials ?? []} />
      )}
    </div>
  );
}

function BomDialog({ open, onOpenChange, productId, materials }: { open: boolean; onOpenChange: (v: boolean) => void; productId: number; materials: any[] }) {
  const qc = useQueryClient();
  const { data: product } = useGetProduct(productId, { query: { enabled: open } as any });
  const setBomMut = useSetProductBom();
  const [items, setItems] = useState<{ materialId: string; quantity: string }[]>([]);

  useState(() => {
    if (product?.bom) setItems(product.bom.map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) })));
  });

  const handleSave = async () => {
    await setBomMut.mutateAsync({
      id: productId,
      data: {
        items: items.filter((i) => i.materialId && i.quantity).map((i) => ({ materialId: Number(i.materialId), quantity: Number(i.quantity) })),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>BOM — {product?.name}</DialogTitle></DialogHeader>
        <div className="space-y-2 py-2">
          {(product?.bom ?? []).length === 0 && items.length === 0 && (
            <p className="text-sm text-muted-foreground">Chưa có BOM. Thêm nguyên liệu bên dưới.</p>
          )}
          {(items.length > 0 ? items : (product?.bom ?? []).map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) }))).map((it: any, i: number) => (
            <div key={i} className="grid grid-cols-[2fr_1fr_auto] gap-2">
              <Select value={it.materialId} onValueChange={(v) => setItems((arr) => {
                const base = arr.length > 0 ? arr : (product?.bom ?? []).map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) }));
                return base.map((x: any, j: number) => j === i ? { ...x, materialId: v } : x);
              })}>
                <SelectTrigger><SelectValue placeholder="Nguyên liệu" /></SelectTrigger>
                <SelectContent>{materials.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" placeholder="SL/sản phẩm" value={it.quantity} onChange={(e) => setItems((arr) => {
                const base = arr.length > 0 ? arr : (product?.bom ?? []).map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) }));
                return base.map((x: any, j: number) => j === i ? { ...x, quantity: e.target.value } : x);
              })} />
              <Button type="button" variant="ghost" size="icon" onClick={() => setItems((arr) => {
                const base = arr.length > 0 ? arr : (product?.bom ?? []).map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) }));
                return base.filter((_: any, j: number) => j !== i);
              })}><X className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => setItems((arr) => {
            const base = arr.length > 0 ? arr : (product?.bom ?? []).map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity) }));
            return [...base, { materialId: "", quantity: "" }];
          })}><Plus className="mr-2 h-4 w-4" /> Thêm</Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button onClick={handleSave} disabled={setBomMut.isPending}>Lưu BOM</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
