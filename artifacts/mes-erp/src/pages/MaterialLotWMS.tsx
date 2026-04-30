import { useState } from "react";
import {
  useListMaterialLots,
  useCreateMaterialLot,
  useUpdateMaterialLot,
  useDeleteMaterialLot,
  useGetFifoSuggestion,
  useListWarehouseLocations,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, QrCode, Search, AlertTriangle, Package, Boxes } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUSES = [
  { value: "available", label: "Còn hàng", color: "default" as const },
  { value: "reserved", label: "Đã đặt trước", color: "secondary" as const },
  { value: "used", label: "Đã dùng hết", color: "outline" as const },
  { value: "expired", label: "Hết hạn", color: "destructive" as const },
  { value: "blocked", label: "Đang giữ", color: "secondary" as const },
];

const SOURCES = [
  { value: "self_purchased", label: "Tự mua" },
  { value: "customer_material", label: "Liệu khách hàng" },
];

type FormData = {
  lotNo: string;
  materialCode: string;
  materialName: string;
  supplier: string;
  source: string;
  receivedDate: string;
  quantity: string;
  unit: string;
  remainingQty: string;
  locationCode: string;
  expiryDate: string;
  status: string;
  notes: string;
};

const blank: FormData = {
  lotNo: "",
  materialCode: "",
  materialName: "",
  supplier: "",
  source: "self_purchased",
  receivedDate: new Date().toISOString().slice(0, 10),
  quantity: "",
  unit: "kg",
  remainingQty: "",
  locationCode: "",
  expiryDate: "",
  status: "available",
  notes: "",
};

function daysUntilExpiry(expiryStr: string | null | undefined) {
  if (!expiryStr) return null;
  const now = new Date();
  const d = new Date(expiryStr);
  return Math.ceil((d.getTime() - now.getTime()) / 1000 / 86400);
}

export default function MaterialLotWMS() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(blank);
  const [filterStatus, setFilterStatus] = useState("available");
  const [qrOpen, setQrOpen] = useState(false);
  const [qrLot, setQrLot] = useState<{ lotNo: string; materialCode: string; materialName: string; qrCode: string | null; remainingQty: number; locationCode: string | null; supplier: string | null; receivedDate: string; status: string } | null>(null);

  // FIFO suggest
  const [fifoOpen, setFifoOpen] = useState(false);
  const [fifoMaterial, setFifoMaterial] = useState("");
  const [fifoQty, setFifoQty] = useState("");
  const [fifoSearch, setFifoSearch] = useState<{ materialCode: string; requiredQty: number } | null>(null);

  const { data: lots = [], refetch } = useListMaterialLots({ status: filterStatus === "__all__" ? undefined : filterStatus });
  const { data: locations = [] } = useListWarehouseLocations();
  const { data: fifoResult } = useGetFifoSuggestion(
    fifoSearch ? { materialCode: fifoSearch.materialCode, requiredQty: fifoSearch.requiredQty } : { materialCode: "", requiredQty: 0 },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    { query: { enabled: !!fifoSearch?.materialCode } as any }
  );
  const createMut = useCreateMaterialLot();
  const updateMut = useUpdateMaterialLot();
  const deleteMut = useDeleteMaterialLot();

  // Inventory summary
  const totalKg = lots.reduce((s, l) => s + parseFloat(String(l.remainingQty)), 0);
  const availableKg = lots.filter((l) => l.status === "available").reduce((s, l) => s + parseFloat(String(l.remainingQty)), 0);
  const expiredCount = lots.filter((l) => {
    const d = daysUntilExpiry(l.expiryDate ?? undefined);
    return d !== null && d < 0;
  }).length;
  const nearExpiryCount = lots.filter((l) => {
    const d = daysUntilExpiry(l.expiryDate ?? undefined);
    return d !== null && d >= 0 && d <= 30;
  }).length;

  function openCreate() {
    setEditId(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(l: (typeof lots)[0]) {
    setEditId(l.id);
    setForm({
      lotNo: l.lotNo,
      materialCode: l.materialCode,
      materialName: l.materialName,
      supplier: l.supplier ?? "",
      source: l.source,
      receivedDate: new Date(l.receivedDate).toISOString().slice(0, 10),
      quantity: String(l.quantity),
      unit: l.unit,
      remainingQty: String(l.remainingQty),
      locationCode: l.locationCode ?? "",
      expiryDate: l.expiryDate ? new Date(l.expiryDate).toISOString().slice(0, 10) : "",
      status: l.status,
      notes: l.notes ?? "",
    });
    setOpen(true);
  }

  function openQr(l: (typeof lots)[0]) {
    setQrLot({
      lotNo: l.lotNo,
      materialCode: l.materialCode,
      materialName: l.materialName,
      qrCode: l.qrCode ?? null,
      remainingQty: parseFloat(String(l.remainingQty)),
      locationCode: l.locationCode ?? null,
      supplier: l.supplier ?? null,
      receivedDate: l.receivedDate,
      status: l.status,
    });
    setQrOpen(true);
  }

  async function handleSave() {
    const qty = parseFloat(form.quantity);
    const remQty = form.remainingQty ? parseFloat(form.remainingQty) : qty;
    const payload = {
      lotNo: form.lotNo,
      materialCode: form.materialCode,
      materialName: form.materialName,
      supplier: form.supplier || null,
      source: form.source,
      receivedDate: new Date(form.receivedDate).toISOString(),
      quantity: qty,
      unit: form.unit,
      remainingQty: remQty,
      locationId: null,
      locationCode: form.locationCode || null,
      expiryDate: form.expiryDate ? new Date(form.expiryDate).toISOString() : null,
      status: form.status,
      notes: form.notes || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật lot vật liệu" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã nhập kho lot mới, QR đã tạo" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Xóa lot này?")) return;
    await deleteMut.mutateAsync({ id });
    toast({ title: "Đã xóa" });
    refetch();
  }

  function handleFifoSearch() {
    if (!fifoMaterial || !fifoQty) return;
    setFifoSearch({ materialCode: fifoMaterial, requiredQty: parseFloat(fifoQty) });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tem QR vật liệu & WMS</h1>
          <p className="text-muted-foreground text-sm">Nhập kho, theo dõi lot, FIFO và xuất nhập tồn</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setFifoOpen(true)}>
            <Search className="w-4 h-4 mr-2" /> FIFO Gợi ý
          </Button>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" /> Nhập kho lot mới
          </Button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-lg"><Boxes className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng tồn kho (kg)</p>
                <p className="text-xl font-bold">{availableKg.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg"><Package className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Số lot còn hàng</p>
                <p className="text-2xl font-bold text-green-600">{lots.filter((l) => l.status === "available").length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Hết hạn</p>
                <p className="text-2xl font-bold text-red-600">{expiredCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-lg"><AlertTriangle className="w-5 h-5 text-orange-500" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Sắp hết hạn (≤30 ngày)</p>
                <p className="text-2xl font-bold text-orange-500">{nearExpiryCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lots table */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3 flex-wrap">
            <CardTitle className="text-base flex-1">Danh sách lot vật liệu ({lots.length})</CardTitle>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Lọc trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lot No</TableHead>
                <TableHead>Mã liệu</TableHead>
                <TableHead>Tên vật liệu</TableHead>
                <TableHead>Nguồn</TableHead>
                <TableHead>Ngày nhập</TableHead>
                <TableHead className="text-right">SL nhập</TableHead>
                <TableHead className="text-right">Còn lại</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Hết hạn</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>QR</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lots.length === 0 ? (
                <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : (
                lots.map((l) => {
                  const statusObj = STATUSES.find((s) => s.value === l.status);
                  const daysLeft = daysUntilExpiry(l.expiryDate ?? undefined);
                  const remaining = parseFloat(String(l.remainingQty));
                  const total = parseFloat(String(l.quantity));
                  const usedPct = total > 0 ? Math.round(((total - remaining) / total) * 100) : 0;
                  return (
                    <TableRow key={l.id} className={l.status === "expired" ? "bg-red-50" : ""}>
                      <TableCell className="font-mono font-medium text-xs">{l.lotNo}</TableCell>
                      <TableCell className="font-mono text-xs">{l.materialCode}</TableCell>
                      <TableCell>{l.materialName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {SOURCES.find((s) => s.value === l.source)?.label ?? l.source}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(l.receivedDate).toLocaleDateString("vi-VN")}
                      </TableCell>
                      <TableCell className="text-right">{total.toLocaleString("vi-VN")} {l.unit}</TableCell>
                      <TableCell className="text-right">
                        <div>
                          <span className={remaining < total * 0.2 ? "text-orange-600 font-medium" : "font-medium"}>
                            {remaining.toLocaleString("vi-VN")} {l.unit}
                          </span>
                          <div className="text-xs text-muted-foreground">({usedPct}% đã dùng)</div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{l.locationCode ?? "—"}</TableCell>
                      <TableCell>
                        {daysLeft === null ? "—" : (
                          <span className={daysLeft < 0 ? "text-red-600 font-medium" : daysLeft <= 30 ? "text-orange-500" : "text-muted-foreground"}>
                            {daysLeft < 0 ? `Hết hạn ${Math.abs(daysLeft)}n` : `${daysLeft} ngày`}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusObj?.color ?? "outline"}>{statusObj?.label ?? l.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => openQr(l)} className="gap-1">
                          <QrCode className="w-3 h-3" /> QR
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(l)}><Pencil className="w-3 h-3" /></Button>
                          <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(l.id)}><Trash2 className="w-3 h-3" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* QR Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="max-w-sm" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Tem QR Vật liệu</DialogTitle>
          </DialogHeader>
          {qrLot && (
            <div className="space-y-4">
              <div className="bg-gray-50 border-2 border-dashed rounded-lg p-6 text-center">
                <div className="text-xs text-muted-foreground mb-2">Nội dung QR</div>
                <div className="font-mono font-bold text-sm">{qrLot.qrCode}</div>
                <div className="mt-3"><QrCode className="w-16 h-16 mx-auto text-gray-400" /></div>
              </div>
              <div className="space-y-2 text-sm border rounded-lg p-3">
                <div className="flex justify-between"><span className="text-muted-foreground">Mã liệu</span><span className="font-mono font-medium">{qrLot.materialCode}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Tên liệu</span><span className="font-medium">{qrLot.materialName}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Lot No</span><span className="font-mono">{qrLot.lotNo}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Còn lại</span><span className="font-bold text-green-600">{qrLot.remainingQty.toLocaleString("vi-VN")} kg</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Ngày nhập</span><span>{new Date(qrLot.receivedDate).toLocaleDateString("vi-VN")}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Nhà cung cấp</span><span>{qrLot.supplier ?? "—"}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Vị trí</span><span>{qrLot.locationCode ?? "—"}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Trạng thái</span>
                  <Badge variant={STATUSES.find((s) => s.value === qrLot.status)?.color ?? "outline"}>
                    {STATUSES.find((s) => s.value === qrLot.status)?.label ?? qrLot.status}
                  </Badge>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setQrOpen(false)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FIFO Suggest Dialog */}
      <Dialog open={fifoOpen} onOpenChange={setFifoOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>Gợi ý FIFO xuất liệu</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Mã vật liệu</Label>
                <Input value={fifoMaterial} onChange={(e) => setFifoMaterial(e.target.value)} placeholder="PP-H701" />
              </div>
              <div className="space-y-1">
                <Label>Số lượng cần (kg)</Label>
                <Input type="number" value={fifoQty} onChange={(e) => setFifoQty(e.target.value)} placeholder="200" />
              </div>
            </div>
            <Button onClick={handleFifoSearch} className="w-full">
              <Search className="w-4 h-4 mr-2" /> Tìm lot theo FIFO
            </Button>

            {fifoResult && fifoSearch && (
              <div className="space-y-3">
                {fifoResult.message && (
                  <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0" />
                    <p className="text-sm text-orange-700">{fifoResult.message}</p>
                  </div>
                )}
                {fifoResult.fifoWarning && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                    <p className="text-sm text-red-700 font-medium">Không đúng FIFO. Vẫn còn lot cũ hơn chưa dùng.</p>
                  </div>
                )}
                {(fifoResult.lots as Array<{ id: number; lotNo: string; receivedDate: string; remainingQty: number; suggestQty: number; locationCode: string | null; supplier: string | null }>).length > 0 && (
                  <div className="border rounded-lg overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Lot No</TableHead>
                          <TableHead>Ngày nhập</TableHead>
                          <TableHead className="text-right">Còn lại</TableHead>
                          <TableHead className="text-right">Xuất (FIFO)</TableHead>
                          <TableHead>Vị trí</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(fifoResult.lots as Array<{ id: number; lotNo: string; receivedDate: string; remainingQty: number; suggestQty: number; locationCode: string | null; supplier: string | null }>).map((lot) => (
                          <TableRow key={lot.id}>
                            <TableCell className="font-mono text-xs font-medium">{lot.lotNo}</TableCell>
                            <TableCell className="text-sm">{new Date(lot.receivedDate).toLocaleDateString("vi-VN")}</TableCell>
                            <TableCell className="text-right">{lot.remainingQty.toLocaleString("vi-VN")} kg</TableCell>
                            <TableCell className="text-right font-bold text-blue-600">{lot.suggestQty.toLocaleString("vi-VN")} kg</TableCell>
                            <TableCell className="text-sm">{lot.locationCode ?? "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFifoOpen(false); setFifoSearch(null); setFifoMaterial(""); setFifoQty(""); }}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật lot vật liệu" : "Nhập kho lot vật liệu"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Lot No *</Label>
              <Input value={form.lotNo} onChange={(e) => setForm({ ...form, lotNo: e.target.value })} placeholder="LOT-PP-2026-003" disabled={!!editId} />
            </div>
            <div className="space-y-1">
              <Label>Mã vật liệu *</Label>
              <Input value={form.materialCode} onChange={(e) => setForm({ ...form, materialCode: e.target.value })} placeholder="PP-H701" />
            </div>
            <div className="space-y-1">
              <Label>Tên vật liệu *</Label>
              <Input value={form.materialName} onChange={(e) => setForm({ ...form, materialName: e.target.value })} placeholder="Hạt nhựa PP" />
            </div>
            <div className="space-y-1">
              <Label>Nhà cung cấp</Label>
              <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="Formosa Plastics" />
            </div>
            <div className="space-y-1">
              <Label>Nguồn liệu</Label>
              <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Vị trí kho</Label>
              <Select value={form.locationCode || "__none__"} onValueChange={(v) => setForm({ ...form, locationCode: v === "__none__" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Chọn vị trí" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Chưa chọn</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.locationCode}>{loc.locationCode} - {loc.description ?? loc.warehouse}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Ngày nhập kho *</Label>
              <Input type="date" value={form.receivedDate} onChange={(e) => setForm({ ...form, receivedDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Ngày hết hạn</Label>
              <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Số lượng nhập *</Label>
              <Input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value, remainingQty: e.target.value })} min="0" step="0.1" />
            </div>
            <div className="space-y-1">
              <Label>Đơn vị</Label>
              <Select value={form.unit} onValueChange={(v) => setForm({ ...form, unit: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["kg", "tấn", "bag", "thùng", "pcs"].map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Số lượng còn lại</Label>
              <Input type="number" value={form.remainingQty} onChange={(e) => setForm({ ...form, remainingQty: e.target.value })} min="0" step="0.1" />
            </div>
            <div className="space-y-1">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Ghi chú</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave}>Lưu & Tạo QR</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
