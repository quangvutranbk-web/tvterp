import { useState, useEffect, useRef } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, X, FileText, Upload, Download, Search } from "lucide-react";
import * as XLSX from "xlsx";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type ImportRow = { sku: string; customerCode?: string | null; name: string; unit: string; unitPrice?: number };

export function Products() {
  const qc = useQueryClient();
  const { data: products, isLoading } = useListProducts();
  const { data: materials } = useListMaterials();
  const createMut = useCreateProduct();
  const deleteMut = useDeleteProduct();

  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState("");
  const [customerCode, setCustomerCode] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("cái");
  const [unitPrice, setUnitPrice] = useState("");
  const [materialType, setMaterialType] = useState("self_material");

  const [search, setSearch] = useState("");
  const [bomOpen, setBomOpen] = useState(false);
  const [bomProductId, setBomProductId] = useState<number | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{ successCount: number; errorCount: number; errors: { row: number; reason: string }[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = (products ?? []).filter((p) => {
    const q = search.toLowerCase();
    return !q || p.sku.toLowerCase().includes(q) || p.name.toLowerCase().includes(q) || (p.customerCode ?? "").toLowerCase().includes(q);
  });

  const handleCreate = async () => {
    if (!sku || !name) return;
    await createMut.mutateAsync({
      data: {
        sku, name, unit,
        unitPrice: unitPrice ? Number(unitPrice) : 0,
        cycleTimeSec: 0,
        cavities: 1,
        customerCode: customerCode || null,
        materialType,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    setSku(""); setCustomerCode(""); setName(""); setUnit("cái"); setUnitPrice(""); setMaterialType("self_material");
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa sản phẩm này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
  };

  const handleExport = () => {
    window.location.href = `${BASE}/api/products/export`;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target?.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const json: any[] = XLSX.utils.sheet_to_json(ws);
      const rows: ImportRow[] = json.map((r) => ({
        sku: String(r["Mã NB (SKU)"] ?? r["sku"] ?? r["SKU"] ?? "").trim(),
        customerCode: r["Mã KH"] ?? r["customerCode"] ?? null,
        name: String(r["Tên sản phẩm"] ?? r["name"] ?? r["Tên"] ?? "").trim(),
        unit: String(r["Đơn vị"] ?? r["unit"] ?? "cái").trim(),
        unitPrice: Number(r["Đơn giá"] ?? r["unitPrice"] ?? 0),
      }));
      setImportRows(rows);
      setImportResult(null);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = "";
  };

  const handleImport = async () => {
    setImportLoading(true);
    try {
      const res = await fetch(`${BASE}/api/products/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importRows }),
      });
      const result = await res.json();
      setImportResult(result);
      await qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
    } finally {
      setImportLoading(false);
    }
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Sản phẩm</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Xuất Excel</Button>
          <Button variant="outline" onClick={() => { setImportOpen(true); setImportRows([]); setImportResult(null); }}>
            <Upload className="mr-2 h-4 w-4" /> Nhập Excel
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Thêm sản phẩm</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Sản phẩm mới</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Mã SKU (Nội bộ)</Label><Input value={sku} onChange={(e) => setSku(e.target.value)} placeholder="SP00X" /></div>
                  <div><Label>Mã KH (tùy chọn)</Label><Input value={customerCode} onChange={(e) => setCustomerCode(e.target.value)} placeholder="ABC-001" /></div>
                </div>
                <div><Label>Tên sản phẩm</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Đơn vị</Label><Input value={unit} onChange={(e) => setUnit(e.target.value)} /></div>
                  <div><Label>Đơn giá</Label><Input type="number" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} /></div>
                </div>
                <div>
                  <Label>Loại nguyên liệu</Label>
                  <Select value={materialType} onValueChange={setMaterialType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="self_material">Nguyên liệu tự cấp</SelectItem>
                      <SelectItem value="customer_material">Nguyên liệu khách cấp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
                <Button onClick={handleCreate} disabled={createMut.isPending}>Lưu</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Tìm theo mã SKU, mã KH hoặc tên..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách sản phẩm ({filtered.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã hàng</TableHead>
                <TableHead>Tên</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead>Nguyên liệu</TableHead>
                <TableHead className="text-right">Đơn giá</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-mono text-sm font-medium">{p.sku}</span>
                      {p.customerCode && (
                        <Badge variant="outline" className="w-fit text-xs font-normal">KH: {p.customerCode}</Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{p.name}</TableCell>
                  <TableCell>{p.unit}</TableCell>
                  <TableCell>
                    <Badge variant={(p as any).materialType === "customer_material" ? "secondary" : "outline"} className="text-xs">
                      {(p as any).materialType === "customer_material" ? "Khách cấp" : "Tự cấp"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-mono">{Number(p.unitPrice).toLocaleString("vi-VN")} ₫</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setBomProductId(p.id); setBomOpen(true); }}><FileText className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(p.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow><TableCell colSpan={5} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {bomProductId !== null && (
        <BomDialog open={bomOpen} onOpenChange={setBomOpen} productId={bomProductId} materials={materials ?? []} />
      )}

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Nhập sản phẩm từ Excel</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              File Excel cần có cột: <strong>Mã NB (SKU)</strong>, <strong>Mã KH</strong> (tùy chọn), <strong>Tên sản phẩm</strong>, <strong>Đơn vị</strong>, <strong>Đơn giá</strong>.
              Nếu mã SKU đã tồn tại, dữ liệu sẽ được cập nhật.
            </p>
            <div className="flex gap-2">
              <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={handleFileChange} />
              <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="mr-2 h-4 w-4" /> Chọn file Excel</Button>
              {importRows.length > 0 && <span className="text-sm text-muted-foreground self-center">Đã đọc {importRows.length} dòng</span>}
            </div>
            {importRows.length > 0 && !importResult && (
              <div className="border rounded max-h-48 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>SKU</TableHead><TableHead>Mã KH</TableHead><TableHead>Tên</TableHead><TableHead>ĐV</TableHead><TableHead>Đơn giá</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importRows.slice(0, 20).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{r.sku}</TableCell>
                        <TableCell className="text-xs">{r.customerCode ?? ""}</TableCell>
                        <TableCell className="text-xs">{r.name}</TableCell>
                        <TableCell className="text-xs">{r.unit}</TableCell>
                        <TableCell className="text-xs">{r.unitPrice?.toLocaleString("vi-VN")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {importResult && (
              <div className="rounded p-3 bg-muted text-sm space-y-1">
                <p className="font-medium">Kết quả: <span className="text-green-600">{importResult.successCount} thành công</span>{importResult.errorCount > 0 && <span className="text-red-500">, {importResult.errorCount} lỗi</span>}</p>
                {importResult.errors.slice(0, 5).map((e, i) => <p key={i} className="text-red-500 text-xs">Dòng {e.row}: {e.reason}</p>)}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Đóng</Button>
            {importRows.length > 0 && !importResult && (
              <Button onClick={handleImport} disabled={importLoading}>{importLoading ? "Đang nhập..." : `Nhập ${importRows.length} sản phẩm`}</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BomDialog({ open, onOpenChange, productId, materials }: { open: boolean; onOpenChange: (v: boolean) => void; productId: number; materials: any[] }) {
  const qc = useQueryClient();
  const { data: product } = useGetProduct(productId, { query: { enabled: open } as any });
  const setBomMut = useSetProductBom();
  const [items, setItems] = useState<{ materialId: string; quantity: string; scrapRate: string }[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (open) { setLoaded(false); }
  }, [open, productId]);

  useEffect(() => {
    if (product?.bom && !loaded) {
      setItems(product.bom.map((b: any) => ({ materialId: String(b.materialId), quantity: String(b.quantity), scrapRate: String(b.scrapRate ?? 0) })));
      setLoaded(true);
    }
  }, [product, loaded]);

  const addItem = () => setItems((a) => [...a, { materialId: "", quantity: "", scrapRate: "0" }]);
  const removeItem = (i: number) => setItems((a) => a.filter((_, j) => j !== i));
  const updateItem = (i: number, k: "materialId" | "quantity" | "scrapRate", v: string) =>
    setItems((a) => a.map((x, j) => j === i ? { ...x, [k]: v } : x));

  const handleSave = async () => {
    await setBomMut.mutateAsync({
      id: productId,
      data: {
        items: items.filter((i) => i.materialId && i.quantity).map((i) => ({
          materialId: Number(i.materialId),
          quantity: Number(i.quantity),
          scrapRate: Number(i.scrapRate || 0),
        })),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Định mức BOM — {product?.name}</DialogTitle></DialogHeader>
        <div className="space-y-2 py-2">
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground py-2">Chưa có BOM. Nhấn "Thêm" để bắt đầu.</p>
          )}
          <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 text-xs font-medium text-muted-foreground px-1">
            <span>Nguyên liệu</span><span>SL/sản phẩm</span><span>Tỷ lệ hao (%)</span><span></span>
          </div>
          {items.map((it, i) => (
            <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2 items-center">
              <Select value={it.materialId} onValueChange={(v) => updateItem(i, "materialId", v)}>
                <SelectTrigger><SelectValue placeholder="Chọn nguyên liệu" /></SelectTrigger>
                <SelectContent>{materials.map((m) => <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name}</SelectItem>)}</SelectContent>
              </Select>
              <Input type="number" placeholder="SL/SP" value={it.quantity} onChange={(e) => updateItem(i, "quantity", e.target.value)} />
              <Input type="number" placeholder="% hao" min="0" max="100" value={it.scrapRate} onChange={(e) => updateItem(i, "scrapRate", e.target.value)} />
              <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(i)}><X className="h-4 w-4" /></Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addItem}><Plus className="mr-2 h-4 w-4" /> Thêm nguyên liệu</Button>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button onClick={handleSave} disabled={setBomMut.isPending}>Lưu BOM</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
