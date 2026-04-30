import { useState } from "react";
import {
  useListEquipmentAssets,
  useCreateEquipmentAsset,
  useUpdateEquipmentAsset,
  useDeleteEquipmentAsset,
  useLogAssetScan,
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
import { Plus, Pencil, Trash2, QrCode, Cpu, AlertTriangle, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = [
  { value: "may_ep", label: "Máy ép" },
  { value: "khuon", label: "Khuôn" },
  { value: "robot", label: "Robot" },
  { value: "bang_tai", label: "Băng tải" },
  { value: "may_hut_lieu", label: "Máy hút liệu" },
  { value: "may_say_lieu", label: "Máy sấy liệu" },
  { value: "may_nuoc_nong_nuoc", label: "Máy nước nóng (nước)" },
  { value: "may_nuoc_nong_dau", label: "Máy nước nóng (dầu)" },
  { value: "may_nen_khi", label: "Máy nén khí" },
  { value: "may_tron", label: "Máy trộn" },
  { value: "may_bam", label: "Máy băm" },
  { value: "thap_nuoc", label: "Tháp nước" },
  { value: "chiller", label: "Chiller" },
  { value: "hot_runner", label: "Hot runner" },
  { value: "other", label: "Thiết bị khác" },
];

const STATUSES = [
  { value: "running", label: "Đang chạy", color: "default" as const },
  { value: "stopped", label: "Dừng", color: "secondary" as const },
  { value: "maintenance", label: "Bảo trì", color: "secondary" as const },
  { value: "broken", label: "Hỏng", color: "destructive" as const },
  { value: "idle", label: "Không hoạt động", color: "outline" as const },
];

type FormData = {
  assetCode: string;
  assetName: string;
  category: string;
  model: string;
  serialNumber: string;
  manufacturer: string;
  location: string;
  status: string;
  purchaseDate: string;
  maintenanceCycleDays: string;
  lastMaintenanceDate: string;
  note: string;
};

const blank: FormData = {
  assetCode: "",
  assetName: "",
  category: "may_ep",
  model: "",
  serialNumber: "",
  manufacturer: "",
  location: "",
  status: "running",
  purchaseDate: "",
  maintenanceCycleDays: "90",
  lastMaintenanceDate: "",
  note: "",
};

function toDateInput(isoStr: string | null | undefined) {
  if (!isoStr) return "";
  return new Date(isoStr).toISOString().slice(0, 10);
}

function daysUntil(dateStr: string | null | undefined) {
  if (!dateStr) return null;
  const now = new Date();
  const d = new Date(dateStr);
  return Math.ceil((d.getTime() - now.getTime()) / 1000 / 86400);
}

export default function EquipmentAssets() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrAsset, setQrAsset] = useState<{ assetCode: string; assetName: string; qrCode: string | null; status: string; location: string | null; nextMaintenanceDate: string | null } | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormData>(blank);
  const [filterCat, setFilterCat] = useState("__all__");
  const [filterStatus, setFilterStatus] = useState("__all__");

  const { data: assets = [], refetch } = useListEquipmentAssets({});
  const createMut = useCreateEquipmentAsset();
  const updateMut = useUpdateEquipmentAsset();
  const deleteMut = useDeleteEquipmentAsset();
  const scanMut = useLogAssetScan();

  const filtered = assets.filter((a) => {
    if (filterCat !== "__all__" && a.category !== filterCat) return false;
    if (filterStatus !== "__all__" && a.status !== filterStatus) return false;
    return true;
  });

  // Stats
  const runningCount = assets.filter((a) => a.status === "running").length;
  const brokenCount = assets.filter((a) => a.status === "broken" || a.status === "maintenance").length;
  const overdueCount = assets.filter((a) => {
    const d = daysUntil(a.nextMaintenanceDate ?? undefined);
    return d !== null && d < 0;
  }).length;

  function openCreate() {
    setEditId(null);
    setForm(blank);
    setOpen(true);
  }

  function openEdit(a: (typeof assets)[0]) {
    setEditId(a.id);
    setForm({
      assetCode: a.assetCode,
      assetName: a.assetName,
      category: a.category,
      model: a.model ?? "",
      serialNumber: a.serialNumber ?? "",
      manufacturer: a.manufacturer ?? "",
      location: a.location ?? "",
      status: a.status,
      purchaseDate: toDateInput(a.purchaseDate),
      maintenanceCycleDays: a.maintenanceCycleDays != null ? String(a.maintenanceCycleDays) : "90",
      lastMaintenanceDate: toDateInput(a.lastMaintenanceDate),
      note: a.note ?? "",
    });
    setOpen(true);
  }

  function openQr(a: (typeof assets)[0]) {
    setQrAsset({
      assetCode: a.assetCode,
      assetName: a.assetName,
      qrCode: a.qrCode ?? null,
      status: a.status,
      location: a.location ?? null,
      nextMaintenanceDate: a.nextMaintenanceDate ?? null,
    });
    setQrOpen(true);
  }

  async function handleSave() {
    const payload = {
      assetCode: form.assetCode,
      assetName: form.assetName,
      category: form.category,
      model: form.model || null,
      serialNumber: form.serialNumber || null,
      manufacturer: form.manufacturer || null,
      location: form.location || null,
      status: form.status,
      purchaseDate: form.purchaseDate ? new Date(form.purchaseDate).toISOString() : null,
      maintenanceCycleDays: form.maintenanceCycleDays ? Number(form.maintenanceCycleDays) : null,
      lastMaintenanceDate: form.lastMaintenanceDate ? new Date(form.lastMaintenanceDate).toISOString() : null,
      note: form.note || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật thiết bị" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã thêm thiết bị mới" });
      }
      setOpen(false);
      refetch();
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  }

  async function handleDelete(id: number) {
    if (!confirm("Xóa thiết bị này?")) return;
    await deleteMut.mutateAsync({ id });
    toast({ title: "Đã xóa" });
    refetch();
  }

  async function handleScanLog(id: number) {
    await scanMut.mutateAsync({ id, data: { scannedBy: "admin", action: "view" } });
    toast({ title: "Đã ghi nhận lần quét QR" });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý thiết bị QR</h1>
          <p className="text-muted-foreground text-sm">Theo dõi tài sản, bảo trì và quét mã QR thiết bị</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" /> Thêm thiết bị
        </Button>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-lg"><Cpu className="w-5 h-5 text-blue-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Tổng thiết bị</p>
                <p className="text-2xl font-bold">{assets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-green-100 p-2 rounded-lg"><CheckCircle className="w-5 h-5 text-green-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Đang vận hành</p>
                <p className="text-2xl font-bold text-green-600">{runningCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-red-100 p-2 rounded-lg"><AlertTriangle className="w-5 h-5 text-red-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Hỏng/Bảo trì</p>
                <p className="text-2xl font-bold text-red-600">{brokenCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="bg-orange-100 p-2 rounded-lg"><QrCode className="w-5 h-5 text-orange-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Quá hạn bảo trì</p>
                <p className="text-2xl font-bold text-orange-600">{overdueCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter + Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3 flex-wrap">
            <CardTitle className="text-base flex-1">Danh sách thiết bị ({filtered.length})</CardTitle>
            <Select value={filterCat} onValueChange={setFilterCat}>
              <SelectTrigger className="w-44">
                <SelectValue placeholder="Lọc loại thiết bị" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả loại</SelectItem>
                {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Lọc trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả TT</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã thiết bị</TableHead>
                <TableHead>Tên thiết bị</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Bảo trì tiếp theo</TableHead>
                <TableHead>QR</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length === 0 ? (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : (
                filtered.map((a) => {
                  const catLabel = CATEGORIES.find((c) => c.value === a.category)?.label ?? a.category;
                  const statusObj = STATUSES.find((s) => s.value === a.status);
                  const daysLeft = daysUntil(a.nextMaintenanceDate ?? undefined);
                  return (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono font-medium">{a.assetCode}</TableCell>
                      <TableCell>{a.assetName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">{catLabel}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{a.location ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={statusObj?.color ?? "outline"}>{statusObj?.label ?? a.status}</Badge>
                      </TableCell>
                      <TableCell>
                        {daysLeft === null ? "—" : (
                          <span className={daysLeft < 0 ? "text-red-600 font-medium" : daysLeft < 14 ? "text-orange-500" : "text-green-600"}>
                            {daysLeft < 0 ? `Quá hạn ${Math.abs(daysLeft)} ngày` : daysLeft === 0 ? "Hôm nay" : `${daysLeft} ngày nữa`}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => openQr(a)} className="gap-1">
                          <QrCode className="w-3 h-3" /> QR
                        </Button>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="icon" variant="ghost" onClick={() => openEdit(a)}><Pencil className="w-3 h-3" /></Button>
                          <Button size="icon" variant="ghost" className="text-red-500" onClick={() => handleDelete(a.id)}><Trash2 className="w-3 h-3" /></Button>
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
            <DialogTitle>Mã QR Thiết bị</DialogTitle>
          </DialogHeader>
          {qrAsset && (
            <div className="space-y-4">
              {/* QR Code display as text/visual */}
              <div className="bg-gray-50 border-2 border-dashed rounded-lg p-6 text-center">
                <div className="text-xs text-muted-foreground mb-2">Nội dung QR</div>
                <div className="font-mono font-bold text-lg">{qrAsset.qrCode}</div>
                <div className="mt-3">
                  <QrCode className="w-16 h-16 mx-auto text-gray-400" />
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mã thiết bị</span>
                  <span className="font-mono font-medium">{qrAsset.assetCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tên</span>
                  <span className="font-medium">{qrAsset.assetName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vị trí</span>
                  <span>{qrAsset.location ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Trạng thái</span>
                  <Badge variant={STATUSES.find((s) => s.value === qrAsset.status)?.color ?? "outline"}>
                    {STATUSES.find((s) => s.value === qrAsset.status)?.label ?? qrAsset.status}
                  </Badge>
                </div>
                {qrAsset.nextMaintenanceDate && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">BT tiếp theo</span>
                    <span>{new Date(qrAsset.nextMaintenanceDate).toLocaleDateString("vi-VN")}</span>
                  </div>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setQrOpen(false)}>Đóng</Button>
            {qrAsset && (
              <Button onClick={async () => {
                const asset = assets.find((a) => a.assetCode === qrAsset.assetCode);
                if (asset) await handleScanLog(asset.id);
              }}>Ghi nhận quét QR</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" aria-describedby={undefined}>
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật thiết bị" : "Thêm thiết bị mới"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label>Mã thiết bị *</Label>
              <Input value={form.assetCode} onChange={(e) => setForm({ ...form, assetCode: e.target.value })} placeholder="ASSET-M001" disabled={!!editId} />
            </div>
            <div className="space-y-1">
              <Label>Tên thiết bị *</Label>
              <Input value={form.assetName} onChange={(e) => setForm({ ...form, assetName: e.target.value })} placeholder="Máy ép nhựa 160T" />
            </div>
            <div className="space-y-1">
              <Label>Loại thiết bị *</Label>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Trạng thái *</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Model</Label>
              <Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="HT-160T" />
            </div>
            <div className="space-y-1">
              <Label>Số serial</Label>
              <Input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Hãng sản xuất</Label>
              <Input value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} placeholder="Haitian International" />
            </div>
            <div className="space-y-1">
              <Label>Vị trí</Label>
              <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Xưởng A - Vị trí 1" />
            </div>
            <div className="space-y-1">
              <Label>Ngày mua</Label>
              <Input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Chu kỳ bảo trì (ngày)</Label>
              <Input type="number" value={form.maintenanceCycleDays} onChange={(e) => setForm({ ...form, maintenanceCycleDays: e.target.value })} placeholder="90" />
            </div>
            <div className="space-y-1">
              <Label>Lần bảo trì gần nhất</Label>
              <Input type="date" value={form.lastMaintenanceDate} onChange={(e) => setForm({ ...form, lastMaintenanceDate: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Ghi chú</Label>
              <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
