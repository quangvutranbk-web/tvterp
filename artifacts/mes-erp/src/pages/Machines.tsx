import { useState } from "react";
import {
  useListMachines, useCreateMachine, useUpdateMachine, useDeleteMachine,
  useListProductionOrders,
  getListMachinesQueryKey, type Machine,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, AlertTriangle, QrCode, Factory } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number) { return n.toLocaleString("vi-VN"); }
function fmtCur(v: unknown) {
  const n = Number(v);
  return isNaN(n) || v == null ? "—" : fmt(Math.round(n)) + " đ";
}
function fmtDate(s: string | null | undefined) {
  if (!s) return "—";
  return new Date(s).toLocaleDateString("vi-VN");
}

// ─── Status maps ──────────────────────────────────────────────────────────────
const PROD_STATUS: Record<string, { label: string; cls: string }> = {
  running:     { label: "Đang chạy",  cls: "bg-green-100 text-green-800" },
  idle:        { label: "Chờ",        cls: "bg-gray-100 text-gray-600" },
  stopped:     { label: "Dừng",       cls: "bg-red-100 text-red-700" },
  maintenance: { label: "Bảo trì",    cls: "bg-yellow-100 text-yellow-800" },
};

const MACHINE_STATUS_OPTS = [
  { value: "__none__",             label: "— Chưa xác định —" },
  { value: "good",                 label: "Tốt" },
  { value: "maintenance_needed",   label: "Cần bảo trì" },
  { value: "breakdown",            label: "Hỏng hóc" },
  { value: "new",                  label: "Máy mới" },
  { value: "retired",              label: "Ngừng sử dụng" },
];

const MACHINE_STATUS_CLS: Record<string, string> = {
  good:               "bg-emerald-100 text-emerald-700",
  maintenance_needed: "bg-amber-100 text-amber-700",
  breakdown:          "bg-red-100 text-red-700",
  new:                "bg-blue-100 text-blue-700",
  retired:            "bg-gray-200 text-gray-500",
};

const MACHINE_STATUS_LABELS: Record<string, string> = {
  good: "Tốt", maintenance_needed: "Cần bảo trì", breakdown: "Hỏng hóc",
  new: "Máy mới", retired: "Ngừng sử dụng",
};

// ─── Form types ───────────────────────────────────────────────────────────────
type MachineForm = {
  // Tab 1 — Thông tin máy
  code: string; name: string; assetCode: string; machineType: string;
  brand: string; model: string; tonnage: string; serialNumber: string;
  location: string; status: string; machineStatus: string; conditionPercent: string;
  // Tab 2 — Tài chính & khấu hao
  purchaseDate: string; purchasePrice: string; usefulLifeYears: string;
  monthlyDepreciation: string; depreciationPerHour: string;
  nextInstallmentDueDate: string; nextInstallmentAmount: string;
  totalPaidAmount: string; remainingDebt: string;
  // Tab 3 — Bảo trì
  lastMaintenanceDate: string; nextMaintenanceDate: string;
  maintenanceCycleDays: string; machineHistoryNote: string;
  // Tab 5 — QR
  qrCode: string;
};

const blank: MachineForm = {
  code: "", name: "", assetCode: "", machineType: "Máy ép nhựa",
  brand: "", model: "", tonnage: "160", serialNumber: "",
  location: "", status: "idle", machineStatus: "__none__", conditionPercent: "",
  purchaseDate: "", purchasePrice: "0", usefulLifeYears: "10",
  monthlyDepreciation: "", depreciationPerHour: "",
  nextInstallmentDueDate: "", nextInstallmentAmount: "",
  totalPaidAmount: "", remainingDebt: "",
  lastMaintenanceDate: "", nextMaintenanceDate: "",
  maintenanceCycleDays: "180", machineHistoryNote: "",
  qrCode: "",
};

function machineToForm(m: Machine): MachineForm {
  return {
    code: m.code,
    name: m.name,
    assetCode: m.assetCode ?? "",
    machineType: m.machineType ?? "Máy ép nhựa",
    brand: m.brand ?? "",
    model: m.model ?? "",
    tonnage: String(m.tonnage),
    serialNumber: m.serialNumber ?? "",
    location: m.location ?? "",
    status: m.status,
    machineStatus: m.machineStatus ?? "__none__",
    conditionPercent: m.conditionPercent != null ? String(m.conditionPercent) : "",
    purchaseDate: m.purchaseDate ? String(m.purchaseDate).slice(0, 10) : "",
    purchasePrice: String(m.purchasePrice ?? 0),
    usefulLifeYears: String(m.usefulLifeYears ?? 10),
    monthlyDepreciation: m.monthlyDepreciation != null ? String(m.monthlyDepreciation) : "",
    depreciationPerHour: m.depreciationPerHour != null ? String(m.depreciationPerHour) : "",
    nextInstallmentDueDate: m.nextInstallmentDueDate ?? "",
    nextInstallmentAmount: m.nextInstallmentAmount != null ? String(m.nextInstallmentAmount) : "",
    totalPaidAmount: m.totalPaidAmount != null ? String(m.totalPaidAmount) : "",
    remainingDebt: m.remainingDebt != null ? String(m.remainingDebt) : "",
    lastMaintenanceDate: m.lastMaintenanceDate ?? "",
    nextMaintenanceDate: m.nextMaintenanceDate ?? "",
    maintenanceCycleDays: m.maintenanceCycleDays != null ? String(m.maintenanceCycleDays) : "180",
    machineHistoryNote: m.machineHistoryNote ?? "",
    qrCode: m.qrCode ?? "",
  };
}

function formToPayload(f: MachineForm) {
  const num = (s: string) => s === "" ? null : Number(s);
  const str = (s: string) => s === "" ? null : s;
  return {
    code: f.code.trim(),
    name: f.name.trim(),
    assetCode: str(f.assetCode),
    machineType: f.machineType || "Máy ép nhựa",
    brand: str(f.brand),
    model: str(f.model),
    tonnage: Number(f.tonnage) || 160,
    serialNumber: str(f.serialNumber),
    location: str(f.location),
    status: f.status,
    machineStatus: f.machineStatus === "__none__" ? null : f.machineStatus || null,
    conditionPercent: num(f.conditionPercent),
    purchaseDate: f.purchaseDate ? new Date(f.purchaseDate).toISOString() : null,
    purchasePrice: Number(f.purchasePrice) || 0,
    usefulLifeYears: Number(f.usefulLifeYears) || 10,
    monthlyDepreciation: num(f.monthlyDepreciation),
    depreciationPerHour: num(f.depreciationPerHour),
    nextInstallmentDueDate: str(f.nextInstallmentDueDate),
    nextInstallmentAmount: num(f.nextInstallmentAmount),
    totalPaidAmount: num(f.totalPaidAmount),
    remainingDebt: num(f.remainingDebt),
    lastMaintenanceDate: str(f.lastMaintenanceDate),
    nextMaintenanceDate: str(f.nextMaintenanceDate),
    maintenanceCycleDays: num(f.maintenanceCycleDays),
    machineHistoryNote: str(f.machineHistoryNote),
    qrCode: str(f.qrCode),
  };
}

// Auto-calculate monthly depreciation
function calcMonthlyDep(purchasePrice: string, usefulLifeYears: string): number | null {
  const pp = Number(purchasePrice);
  const uly = Number(usefulLifeYears);
  if (!pp || !uly) return null;
  return Math.round(pp / uly / 12);
}

// ─── Maintenance alert icon ───────────────────────────────────────────────────
function MaintenanceAlert({ m }: { m: Machine }) {
  if (!m.nextMaintenanceDate) return null;
  const daysLeft = Math.ceil((new Date(m.nextMaintenanceDate).getTime() - Date.now()) / 86_400_000);
  if (daysLeft > 14) return null;
  return (
    <span title={`Bảo trì ${daysLeft <= 0 ? "đã quá hạn!" : `sau ${daysLeft} ngày`}`}>
      <AlertTriangle className={`h-3.5 w-3.5 inline ml-1 ${daysLeft <= 0 ? "text-red-500" : "text-amber-500"}`} />
    </span>
  );
}

// ─── Production history tab ───────────────────────────────────────────────────
function ProductionHistoryTab({ machineId }: { machineId: number | null }) {
  const { data: orders } = useListProductionOrders(
    machineId ? { machineId } : undefined,
    { query: { enabled: !!machineId } as any }
  );
  if (!machineId) {
    return <p className="text-sm text-muted-foreground py-4">Lưu máy trước để xem lịch sử sản xuất.</p>;
  }
  if (!orders || orders.length === 0) {
    return <p className="text-sm text-muted-foreground py-4">Chưa có lệnh sản xuất nào trên máy này.</p>;
  }
  return (
    <div className="overflow-auto max-h-72">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Số lệnh</TableHead>
            <TableHead>Sản phẩm</TableHead>
            <TableHead className="text-right">Kế hoạch</TableHead>
            <TableHead className="text-right">Thực tế OK</TableHead>
            <TableHead>Trạng thái</TableHead>
            <TableHead>Ngày tạo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {orders.map((o) => (
            <TableRow key={o.id}>
              <TableCell className="font-mono text-sm">{o.code}</TableCell>
              <TableCell>{o.productName ?? "—"}</TableCell>
              <TableCell className="text-right">{fmt(o.plannedQty)}</TableCell>
              <TableCell className="text-right">{fmt(o.okQty ?? 0)}</TableCell>
              <TableCell><Badge variant="outline">{o.status}</Badge></TableCell>
              <TableCell>{fmtDate(o.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// ─── QR display tab ───────────────────────────────────────────────────────────
function QrTab({ machine, form, onChange }: {
  machine: Machine | null;
  form: MachineForm;
  onChange: (v: string) => void;
}) {
  const display = form.qrCode || machine?.code || "";
  return (
    <div className="space-y-4">
      <div>
        <Label>Nội dung QR / Mã tài sản</Label>
        <Input
          value={form.qrCode}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nhập nội dung QR hoặc URL tài sản..."
          className="mt-1"
        />
        <p className="text-xs text-muted-foreground mt-1">Để trống sẽ dùng mã máy làm QR code.</p>
      </div>
      {display && (
        <div className="border rounded-lg p-4 flex flex-col items-center gap-3 bg-muted/30">
          <QrCode className="h-8 w-8 text-muted-foreground" />
          <div className="text-center">
            <p className="font-mono text-sm font-semibold">{display}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Mã: {machine?.assetCode || machine?.code || "—"} | {machine?.name || form.name || "—"}
            </p>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            Sử dụng máy in QR để in nhãn tài sản. Dán lên thân máy tại vị trí dễ quét.
          </p>
        </div>
      )}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export function Machines() {
  const { data: machines } = useListMachines();
  const qc = useQueryClient();
  const createMut = useCreateMachine();
  const updateMut = useUpdateMachine();
  const deleteMut = useDeleteMachine();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MachineForm>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [dialogTab, setDialogTab] = useState("info");

  const list = machines ?? [];

  // KPI cards
  const totalMachines = list.length;
  const running = list.filter((m) => m.status === "running").length;
  const needsMaintenance = list.filter(
    (m) => m.machineStatus === "maintenance_needed" || m.machineStatus === "breakdown"
  ).length;
  const totalDebt = list.reduce((s, m) => s + Number(m.remainingDebt ?? 0), 0);

  function setF<K extends keyof MachineForm>(k: K, v: MachineForm[K]) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }

  function openCreate() {
    setEditId(null);
    setForm(blank);
    setDialogTab("info");
    setOpen(true);
  }

  function openEdit(m: Machine) {
    setEditId(m.id);
    setForm(machineToForm(m));
    setDialogTab("info");
    setOpen(true);
  }

  const handleSave = async () => {
    try {
      const payload = formToPayload(form);
      if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload });
      else await createMut.mutateAsync({ data: payload });
      await qc.invalidateQueries({ queryKey: getListMachinesQueryKey() });
      setOpen(false);
      toast({ title: editId !== null ? "Đã cập nhật máy" : "Đã thêm máy mới", duration: 5000 });
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    await deleteMut.mutateAsync({ id: deleteId });
    await qc.invalidateQueries({ queryKey: getListMachinesQueryKey() });
    setDeleteId(null);
    toast({ title: "Đã xóa máy", duration: 5000 });
  };

  // Auto-fill monthly depreciation preview
  const calcDep = calcMonthlyDep(form.purchasePrice, form.usefulLifeYears);

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Máy Ép Nhựa</h1>
          <p className="text-sm text-muted-foreground">Quản lý hồ sơ tài sản máy ép</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4 mr-1" /> Thêm máy
        </Button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Tổng máy</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3"><p className="text-2xl font-bold">{totalMachines}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Đang chạy</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3"><p className="text-2xl font-bold text-green-600">{running}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Cần bảo trì / Hỏng</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3"><p className={`text-2xl font-bold ${needsMaintenance > 0 ? "text-amber-600" : "text-muted-foreground"}`}>{needsMaintenance}</p></CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-1 pt-3 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Tổng dư nợ vay</CardTitle></CardHeader>
          <CardContent className="px-4 pb-3"><p className="text-2xl font-bold text-orange-600">{fmtCur(totalDebt)}</p></CardContent>
        </Card>
      </div>

      {/* Machine table */}
      <Card className="border-0 shadow-sm">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead>Mã tài sản / Mã máy</TableHead>
                  <TableHead>Tên máy</TableHead>
                  <TableHead>Hãng / Model</TableHead>
                  <TableHead className="text-center">Tấn lực</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Vận hành</TableHead>
                  <TableHead>Tình trạng</TableHead>
                  <TableHead className="text-center">Tình trạng %</TableHead>
                  <TableHead>Bảo trì tiếp</TableHead>
                  <TableHead className="text-right">Dư nợ</TableHead>
                  <TableHead className="text-right w-20">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((m) => {
                  const ps = PROD_STATUS[m.status] ?? { label: m.status, cls: "bg-gray-100 text-gray-600" };
                  const ms = m.machineStatus ? MACHINE_STATUS_LABELS[m.machineStatus] : null;
                  const msCls = m.machineStatus ? MACHINE_STATUS_CLS[m.machineStatus] : "";
                  return (
                    <TableRow key={m.id} className="hover:bg-muted/20">
                      <TableCell>
                        <div className="font-mono text-xs text-muted-foreground">{m.assetCode || "—"}</div>
                        <div className="font-semibold text-sm">{m.code}</div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-muted-foreground">{m.machineType}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">{m.brand || "—"}</div>
                        <div className="text-xs text-muted-foreground">{m.model || ""}</div>
                      </TableCell>
                      <TableCell className="text-center font-medium">{m.tonnage}T</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{m.location || "—"}</TableCell>
                      <TableCell>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ps.cls}`}>{ps.label}</span>
                      </TableCell>
                      <TableCell>
                        {ms ? (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${msCls}`}>{ms}</span>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-center">
                        {m.conditionPercent != null ? (
                          <span className={`font-medium text-sm ${m.conditionPercent < 50 ? "text-red-600" : m.conditionPercent < 80 ? "text-amber-600" : "text-green-600"}`}>
                            {m.conditionPercent}%
                          </span>
                        ) : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-sm">
                        {m.nextMaintenanceDate ? (
                          <span>{fmtDate(m.nextMaintenanceDate)}<MaintenanceAlert m={m} /></span>
                        ) : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell className="text-right text-sm font-medium">
                        {m.remainingDebt != null && Number(m.remainingDebt) > 0
                          ? <span className="text-orange-600">{fmtCur(m.remainingDebt)}</span>
                          : <span className="text-muted-foreground">—</span>}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(m)}>
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => setDeleteId(m.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {list.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                      <Factory className="h-8 w-8 mx-auto mb-2 opacity-30" />
                      Chưa có máy nào. Nhấn "Thêm máy" để bắt đầu.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId !== null ? "Cập nhật máy" : "Thêm máy mới"}</DialogTitle>
          </DialogHeader>

          <Tabs value={dialogTab} onValueChange={setDialogTab}>
            <TabsList className="grid grid-cols-5 w-full text-xs">
              <TabsTrigger value="info">Thông tin máy</TabsTrigger>
              <TabsTrigger value="finance">Tài chính</TabsTrigger>
              <TabsTrigger value="maintenance">Bảo trì</TabsTrigger>
              <TabsTrigger value="history">Lịch sử SX</TabsTrigger>
              <TabsTrigger value="qr">QR tài sản</TabsTrigger>
            </TabsList>

            {/* ── Tab 1: Thông tin máy ── */}
            <TabsContent value="info" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Mã máy (ngắn) *</Label>
                  <Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="M160-01" className="mt-1" />
                </div>
                <div>
                  <Label>Mã tài sản</Label>
                  <Input value={form.assetCode} onChange={(e) => setF("assetCode", e.target.value)} placeholder="TVT-MAY-001" className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Tên máy *</Label>
                <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Máy ép 160T - Số 1" className="mt-1" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Loại máy</Label>
                  <Input value={form.machineType} onChange={(e) => setF("machineType", e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Số serial</Label>
                  <Input value={form.serialNumber} onChange={(e) => setF("serialNumber", e.target.value)} placeholder="SN-2024-001" className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Hãng sản xuất</Label>
                  <Input value={form.brand} onChange={(e) => setF("brand", e.target.value)} placeholder="HAITIAN, CHEN HSONG..." className="mt-1" />
                </div>
                <div>
                  <Label>Model</Label>
                  <Input value={form.model} onChange={(e) => setF("model", e.target.value)} placeholder="MA1600/700" className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Tấn lực (T) *</Label>
                  <Input type="number" value={form.tonnage} onChange={(e) => setF("tonnage", e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Vị trí</Label>
                  <Input value={form.location} onChange={(e) => setF("location", e.target.value)} placeholder="Xưởng A - Khu 1" className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label>Tình trạng vận hành</Label>
                  <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="running">Đang chạy</SelectItem>
                      <SelectItem value="idle">Chờ</SelectItem>
                      <SelectItem value="stopped">Dừng</SelectItem>
                      <SelectItem value="maintenance">Bảo trì</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tình trạng máy</Label>
                  <Select value={form.machineStatus} onValueChange={(v) => setF("machineStatus", v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MACHINE_STATUS_OPTS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Tình trạng (%)</Label>
                  <Input type="number" min={0} max={100} value={form.conditionPercent}
                    onChange={(e) => setF("conditionPercent", e.target.value)} placeholder="85" className="mt-1" />
                </div>
              </div>
            </TabsContent>

            {/* ── Tab 2: Tài chính & khấu hao ── */}
            <TabsContent value="finance" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Ngày mua</Label>
                  <Input type="date" value={form.purchaseDate} onChange={(e) => setF("purchaseDate", e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Giá mua (đ)</Label>
                  <Input type="number" value={form.purchasePrice} onChange={(e) => setF("purchasePrice", e.target.value)} className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Số năm khấu hao</Label>
                  <Input type="number" value={form.usefulLifeYears} onChange={(e) => setF("usefulLifeYears", e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Khấu hao tháng (đ)</Label>
                  <Input type="number" value={form.monthlyDepreciation}
                    onChange={(e) => setF("monthlyDepreciation", e.target.value)}
                    placeholder={calcDep ? String(calcDep) : "Tự động tính"} className="mt-1" />
                  {calcDep && !form.monthlyDepreciation && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Tự động: {fmt(calcDep)} đ/tháng
                    </p>
                  )}
                </div>
              </div>
              <div>
                <Label>Khấu hao/giờ (đ)</Label>
                <Input type="number" value={form.depreciationPerHour}
                  onChange={(e) => setF("depreciationPerHour", e.target.value)}
                  placeholder="Nhập thủ công hoặc tính từ khấu hao tháng" className="mt-1" />
              </div>
              <div className="border-t pt-3 space-y-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vay / Trả góp</p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Ngày trả kỳ tiếp</Label>
                    <Input type="date" value={form.nextInstallmentDueDate}
                      onChange={(e) => setF("nextInstallmentDueDate", e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label>Số tiền kỳ tới (đ)</Label>
                    <Input type="number" value={form.nextInstallmentAmount}
                      onChange={(e) => setF("nextInstallmentAmount", e.target.value)} className="mt-1" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Đã trả tổng (đ)</Label>
                    <Input type="number" value={form.totalPaidAmount}
                      onChange={(e) => setF("totalPaidAmount", e.target.value)} className="mt-1" />
                  </div>
                  <div>
                    <Label>Còn dư nợ (đ)</Label>
                    <Input type="number" value={form.remainingDebt}
                      onChange={(e) => setF("remainingDebt", e.target.value)} className="mt-1" />
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ── Tab 3: Bảo trì / Sửa chữa ── */}
            <TabsContent value="maintenance" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Ngày bảo trì gần nhất</Label>
                  <Input type="date" value={form.lastMaintenanceDate}
                    onChange={(e) => setF("lastMaintenanceDate", e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label>Ngày bảo trì tiếp theo</Label>
                  <Input type="date" value={form.nextMaintenanceDate}
                    onChange={(e) => setF("nextMaintenanceDate", e.target.value)} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Chu kỳ bảo trì (ngày)</Label>
                <Input type="number" value={form.maintenanceCycleDays}
                  onChange={(e) => setF("maintenanceCycleDays", e.target.value)} placeholder="180" className="mt-1" />
              </div>
              <div>
                <Label>Ghi chú lịch sử máy</Label>
                <Textarea value={form.machineHistoryNote}
                  onChange={(e) => setF("machineHistoryNote", e.target.value)}
                  placeholder="Các sự cố, sửa chữa, thay thế phụ tùng đã thực hiện..."
                  rows={5} className="mt-1" />
              </div>
            </TabsContent>

            {/* ── Tab 4: Lịch sử chạy sản xuất ── */}
            <TabsContent value="history" className="mt-4">
              <ProductionHistoryTab machineId={editId} />
            </TabsContent>

            {/* ── Tab 5: QR tài sản ── */}
            <TabsContent value="qr" className="mt-4">
              <QrTab
                machine={editId !== null ? (list.find((m) => m.id === editId) ?? null) : null}
                form={form}
                onChange={(v) => setF("qrCode", v)}
              />
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            {dialogTab !== "history" && (
              <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
                {editId !== null ? "Lưu thay đổi" : "Thêm máy"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Xác nhận xóa máy</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Thao tác này sẽ xóa vĩnh viễn hồ sơ máy. Không thể hoàn tác.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMut.isPending}>Xóa máy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
