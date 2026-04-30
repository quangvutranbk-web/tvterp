import { useState, useRef } from "react";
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
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Edit2, Trash2, AlertTriangle, Upload, Download, Search } from "lucide-react";
import * as XLSX from "xlsx";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

type MatForm = { code: string; customerCode: string; name: string; unit: string; unitPrice: string; reorderLevel: string };
const emptyMat: MatForm = { code: "", customerCode: "", name: "", unit: "kg", unitPrice: "", reorderLevel: "100" };

type ImportRow = { code: string; customerCode?: string | null; name: string; unit: string; unitPrice?: number; stockQty?: number; reorderLevel?: number };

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

  const [search, setSearch] = useState("");

  const [importOpen, setImportOpen] = useState(false);
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<{ successCount: number; errorCount: number; errors: { row: number; reason: string }[] } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = (materials ?? []).filter((m) => {
    const q = search.toLowerCase();
    return !q || m.code.toLowerCase().includes(q) || m.name.toLowerCase().includes(q) || (m.customerCode ?? "").toLowerCase().includes(q);
  });

  const openCreate = () => { setEditId(null); setForm(emptyMat); setOpen(true); };
  const openEdit = (m: any) => {
    setEditId(m.id);
    setForm({ code: m.code, customerCode: m.customerCode ?? "", name: m.name, unit: m.unit, unitPrice: String(m.unitPrice ?? ""), reorderLevel: String(m.reorderLevel) });
    setOpen(true);
  };
  const handleSave = async () => {
    if (!form.code || !form.name) return;
    const payload = {
      code: form.code,
      name: form.name,
      unit: form.unit,
      unitPrice: form.unitPrice ? Number(form.unitPrice) : 0,
      reorderLevel: Number(form.reorderLevel),
      stockQty: 0,
      customerCode: form.customerCode || null,
    };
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

  const handleExport = () => {
    window.location.href = `${BASE}/api/materials/export`;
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
        code: String(r["Mã NL (NB)"] ?? r["code"] ?? r["Mã"] ?? "").trim(),
        customerCode: r["Mã NL (KH)"] ?? r["customerCode"] ?? null,
        name: String(r["Tên nguyên liệu"] ?? r["name"] ?? r["Tên"] ?? "").trim(),
        unit: String(r["Đơn vị"] ?? r["unit"] ?? "kg").trim(),
        unitPrice: Number(r["Đơn giá"] ?? r["unitPrice"] ?? 0),
        stockQty: Number(r["Tồn kho"] ?? r["stockQty"] ?? 0),
        reorderLevel: Number(r["Mức tái đặt"] ?? r["reorderLevel"] ?? 0),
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
      const res = await fetch(`${BASE}/api/materials/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows: importRows }),
      });
      const result = await res.json();
      setImportResult(result);
      await qc.invalidateQueries({ queryKey: getListMaterialsQueryKey() });
    } finally {
      setImportLoading(false);
    }
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  const lowStock = filtered.filter((m) => m.stockQty <= m.reorderLevel).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Nguyên Liệu</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={handleExport}><Download className="mr-2 h-4 w-4" /> Xuất Excel</Button>
          <Button variant="outline" onClick={() => { setImportOpen(true); setImportRows([]); setImportResult(null); }}>
            <Upload className="mr-2 h-4 w-4" /> Nhập Excel
          </Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm nguyên liệu</Button>
        </div>
      </div>

      {lowStock > 0 && (
        <div className="flex items-center gap-2 rounded-md border border-yellow-400 bg-yellow-50 dark:bg-yellow-950 px-4 py-3 text-sm text-yellow-800 dark:text-yellow-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{lowStock} nguyên liệu sắp hết tồn kho dưới mức an toàn.</span>
        </div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Tìm theo mã NL, mã KH hoặc tên..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách nguyên liệu ({filtered.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã hàng</TableHead>
                <TableHead>Tên nguyên liệu</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead className="text-right">Tồn kho</TableHead>
                <TableHead className="text-right">Mức an toàn</TableHead>
                <TableHead className="text-right">Đơn giá</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((m) => {
                const low = m.stockQty <= m.reorderLevel;
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <div className="flex flex-col gap-0.5">
                        <span className="font-mono text-sm font-medium">{m.code}</span>
                        {m.customerCode && (
                          <Badge variant="outline" className="w-fit text-xs font-normal">KH: {m.customerCode}</Badge>
                        )}
                      </div>
                    </TableCell>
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
              {filtered.length === 0 && (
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
              <div><Label>Mã NL (Nội bộ)</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="NL00X" /></div>
              <div><Label>Mã KH (tùy chọn)</Label><Input value={form.customerCode} onChange={(e) => setF("customerCode", e.target.value)} placeholder="MAT-001" /></div>
            </div>
            <div><Label>Tên nguyên liệu</Label><Input value={form.name} onChange={(e) => setF("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Đơn vị</Label><Input value={form.unit} onChange={(e) => setF("unit", e.target.value)} placeholder="kg" /></div>
              <div><Label>Đơn giá (VNĐ/đơn vị)</Label><Input type="number" value={form.unitPrice} onChange={(e) => setF("unitPrice", e.target.value)} /></div>
            </div>
            <div><Label>Mức an toàn tồn kho</Label><Input type="number" value={form.reorderLevel} onChange={(e) => setF("reorderLevel", e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Nhập nguyên liệu từ Excel</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              File Excel cần có cột: <strong>Mã NL (NB)</strong>, <strong>Mã NL (KH)</strong> (tùy chọn), <strong>Tên nguyên liệu</strong>, <strong>Đơn vị</strong>, <strong>Đơn giá</strong>, <strong>Tồn kho</strong>, <strong>Mức tái đặt</strong>.
              Nếu mã đã tồn tại, dữ liệu sẽ được cập nhật.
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
                      <TableHead>Mã NL</TableHead><TableHead>Mã KH</TableHead><TableHead>Tên</TableHead><TableHead>ĐV</TableHead><TableHead>Tồn kho</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {importRows.slice(0, 20).map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono text-xs">{r.code}</TableCell>
                        <TableCell className="text-xs">{r.customerCode ?? ""}</TableCell>
                        <TableCell className="text-xs">{r.name}</TableCell>
                        <TableCell className="text-xs">{r.unit}</TableCell>
                        <TableCell className="text-xs">{r.stockQty ?? 0}</TableCell>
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
              <Button onClick={handleImport} disabled={importLoading}>{importLoading ? "Đang nhập..." : `Nhập ${importRows.length} nguyên liệu`}</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
