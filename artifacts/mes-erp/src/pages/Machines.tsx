import { useState } from "react";
import {
  useListMachines, useCreateMachine, useUpdateMachine, useDeleteMachine,
  getListMachinesQueryKey, type Machine,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Plus, Edit2, Trash2, Wrench, AlertTriangle, CheckCircle2, Activity } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ─── Constants ────────────────────────────────────────────────────────────────
const PROD_STATUS: Record<string, { label: string; cls: string }> = {
  running:     { label: "Đang chạy",  cls: "bg-green-100 text-green-700" },
  idle:        { label: "Chờ",        cls: "bg-gray-100 text-gray-600" },
  stopped:     { label: "Dừng",       cls: "bg-red-100 text-red-700" },
  maintenance: { label: "Bảo trì",    cls: "bg-yellow-100 text-yellow-700" },
};

const MACHINE_STATUS_OPTS = [
  { value: "good",                label: "Tốt" },
  { value: "maintenance_needed",  label: "Cần bảo trì" },
  { value: "breakdown",           label: "Hỏng hóc" },
  { value: "new",                 label: "Máy mới" },
  { value: "retired",             label: "Ngừng sử dụng" },
];

const MACHINE_STATUS_CLS: Record<string, string> = {
  good:                "bg-emerald-100 text-emerald-700",
  maintenance_needed:  "bg-amber-100 text-amber-700",
  breakdown:           "bg-red-100 text-red-700",
  new:                 "bg-blue-100 text-blue-700",
  retired:             "bg-gray-200 text-gray-500",
};

function fmt(n: number) { return n.toLocaleString("vi-VN"); }
function fmtNum(v: unknown): string {
  const n = Number(v);
  return isNaN(n) ? "—" : fmt(Math.round(n));
}
function fmtPct(v: unknown): string {
  const n = Number(v);
  return isNaN(n) || v === null || v === undefined ? "—" : `${Number(n).toFixed(1)}%`;
}

// ─── Form type ────────────────────────────────────────────────────────────────
type MachineForm = {
  code: string; name: string; tonnage: string; status: string; location: string;
  // new basic
  machineStatus: string; qrCode: string;
  // finance
  purchasePrice: string; purchaseDate: string; usefulLifeYears: string;
  depreciationMethod: string; costPerHour: string;
  depreciationPerHour: string; monthlyDepreciation: string;
  loanAmount: string; monthlyPayment: string; remainingLoan: string;
  // cycle & OEE
  cycleTimeStandard: string; cycleTimeActual: string; cavity: string;
  oee: string; availability: string; performance: string; qualityRate: string;
  // maintenance
  lastMaintenanceDate: string; nextMaintenanceDate: string;
  maintenanceCycleDays: string; downtimeHours: string; breakdownCount: string;
};

const blank: MachineForm = {
  code: "", name: "", tonnage: "160", status: "idle", location: "",
  machineStatus: "good", qrCode: "",
  purchasePrice: "0", purchaseDate: "", usefulLifeYears: "10",
  depreciationMethod: "straight_line", costPerHour: "0",
  depreciationPerHour: "", monthlyDepreciation: "", loanAmount: "",
  monthlyPayment: "", remainingLoan: "",
  cycleTimeStandard: "", cycleTimeActual: "", cavity: "1",
  oee: "", availability: "", performance: "", qualityRate: "",
  lastMaintenanceDate: "", nextMaintenanceDate: "",
  maintenanceCycleDays: "90", downtimeHours: "0", breakdownCount: "0",
};

function machineToForm(m: Machine): MachineForm {
  return {
    code: m.code, name: m.name, tonnage: String(m.tonnage),
    status: m.status, location: m.location ?? "",
    machineStatus: m.machineStatus ?? "good", qrCode: m.qrCode ?? "",
    purchasePrice: String(m.purchasePrice ?? 0),
    purchaseDate: m.purchaseDate ? String(m.purchaseDate).slice(0, 10) : "",
    usefulLifeYears: String(m.usefulLifeYears ?? 10),
    depreciationMethod: m.depreciationMethod ?? "straight_line",
    costPerHour: String(m.costPerHour ?? 0),
    depreciationPerHour: m.depreciationPerHour != null ? String(m.depreciationPerHour) : "",
    monthlyDepreciation: m.monthlyDepreciation != null ? String(m.monthlyDepreciation) : "",
    loanAmount: m.loanAmount != null ? String(m.loanAmount) : "",
    monthlyPayment: m.monthlyPayment != null ? String(m.monthlyPayment) : "",
    remainingLoan: m.remainingLoan != null ? String(m.remainingLoan) : "",
    cycleTimeStandard: m.cycleTimeStandard != null ? String(m.cycleTimeStandard) : "",
    cycleTimeActual: m.cycleTimeActual != null ? String(m.cycleTimeActual) : "",
    cavity: m.cavity != null ? String(m.cavity) : "1",
    oee: m.oee != null ? String(m.oee) : "",
    availability: m.availability != null ? String(m.availability) : "",
    performance: m.performance != null ? String(m.performance) : "",
    qualityRate: m.qualityRate != null ? String(m.qualityRate) : "",
    lastMaintenanceDate: m.lastMaintenanceDate ?? "",
    nextMaintenanceDate: m.nextMaintenanceDate ?? "",
    maintenanceCycleDays: m.maintenanceCycleDays != null ? String(m.maintenanceCycleDays) : "90",
    downtimeHours: m.downtimeHours != null ? String(m.downtimeHours) : "0",
    breakdownCount: m.breakdownCount != null ? String(m.breakdownCount) : "0",
  };
}

function formToPayload(f: MachineForm) {
  const num = (s: string) => s === "" ? null : Number(s);
  return {
    code: f.code, name: f.name, tonnage: Number(f.tonnage),
    status: f.status, location: f.location || null,
    machineStatus: f.machineStatus || null, qrCode: f.qrCode || null,
    purchasePrice: Number(f.purchasePrice),
    purchaseDate: f.purchaseDate ? new Date(f.purchaseDate).toISOString() : null,
    usefulLifeYears: Number(f.usefulLifeYears),
    depreciationMethod: f.depreciationMethod,
    costPerHour: Number(f.costPerHour),
    depreciationPerHour: num(f.depreciationPerHour),
    monthlyDepreciation: num(f.monthlyDepreciation),
    loanAmount: num(f.loanAmount),
    monthlyPayment: num(f.monthlyPayment),
    remainingLoan: num(f.remainingLoan),
    cycleTimeStandard: num(f.cycleTimeStandard),
    cycleTimeActual: num(f.cycleTimeActual),
    cavity: num(f.cavity),
    oee: num(f.oee),
    availability: num(f.availability),
    performance: num(f.performance),
    qualityRate: num(f.qualityRate),
    lastMaintenanceDate: f.lastMaintenanceDate || null,
    nextMaintenanceDate: f.nextMaintenanceDate || null,
    maintenanceCycleDays: num(f.maintenanceCycleDays),
    downtimeHours: num(f.downtimeHours),
    breakdownCount: f.breakdownCount === "" ? 0 : Number(f.breakdownCount),
  };
}

// ─── Maintenance alert ────────────────────────────────────────────────────────
function MaintenanceAlert({ m }: { m: Machine }) {
  if (!m.nextMaintenanceDate) return null;
  const today = new Date();
  const next = new Date(m.nextMaintenanceDate);
  const daysLeft = Math.ceil((next.getTime() - today.getTime()) / (1000 * 86400));
  if (daysLeft <= 7) {
    return (
      <span title={`Bảo trì sau ${daysLeft} ngày`}>
        <AlertTriangle className="h-3.5 w-3.5 text-amber-500 inline ml-1" />
      </span>
    );
  }
  return null;
}

// ─── OEE Ring badge ───────────────────────────────────────────────────────────
function OeeBadge({ value }: { value: unknown }) {
  const n = Number(value);
  if (isNaN(n) || value === null || value === undefined) return <span className="text-gray-400">—</span>;
  const cls = n >= 85 ? "text-green-700 bg-green-100" : n >= 65 ? "text-amber-700 bg-amber-100" : "text-red-700 bg-red-100";
  return <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${cls}`}>{n.toFixed(1)}%</span>;
}

// ─── Field helper ─────────────────────────────────────────────────────────────
function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><Label className="text-xs">{label}</Label>{children}</div>;
}

// ─── Main component ───────────────────────────────────────────────────────────
export function Machines() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: machines, isLoading } = useListMachines();
  const createMut = useCreateMachine();
  const updateMut = useUpdateMachine();
  const deleteMut = useDeleteMachine();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MachineForm>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const setF = (k: keyof MachineForm) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(blank); setOpen(true); };
  const openEdit = (m: Machine) => { setEditId(m.id); setForm(machineToForm(m)); setOpen(true); };

  const handleSave = async () => {
    if (!form.code || !form.name) return;
    try {
      const payload = formToPayload(form) as any;
      if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload });
      else await createMut.mutateAsync({ data: payload });
      await qc.invalidateQueries({ queryKey: getListMachinesQueryKey() });
      setOpen(false);
      toast({ title: editId ? "Đã cập nhật máy" : "Đã thêm máy mới", duration: 5000 });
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

  const calcMonthlyDep = () => {
    const pp = Number(form.purchasePrice);
    const uly = Number(form.usefulLifeYears);
    return uly > 0 ? Math.round(pp / uly / 12) : 0;
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Máy Ép Nhựa</h2>
          <p className="text-sm text-muted-foreground">Quản lý thông tin máy, bảo trì và hiệu suất OEE</p>
        </div>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm máy</Button>
      </div>

      {/* KPI Summary cards */}
      {machines && machines.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Tổng máy</p>
            <p className="text-2xl font-bold">{machines.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Đang chạy</p>
            <p className="text-2xl font-bold text-green-600">{machines.filter(m => m.status === "running").length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">Cần bảo trì</p>
            <p className="text-2xl font-bold text-amber-600">
              {machines.filter(m => m.machineStatus === "maintenance_needed" || m.machineStatus === "breakdown").length}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground">OEE TB</p>
            <p className="text-2xl font-bold text-blue-600">
              {(() => {
                const vals = machines.map(m => Number(m.oee)).filter(n => !isNaN(n) && n > 0);
                return vals.length > 0 ? `${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}%` : "—";
              })()}
            </p>
          </Card>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardHeader><CardTitle>Danh sách máy ép ({machines?.length ?? 0})</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã máy</TableHead>
                  <TableHead>Tên máy</TableHead>
                  <TableHead>Lực ép</TableHead>
                  <TableHead>TT sản xuất</TableHead>
                  <TableHead>Tình trạng máy</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead className="text-center">Chu kỳ (s)</TableHead>
                  <TableHead className="text-center">Cavity</TableHead>
                  <TableHead className="text-center">OEE</TableHead>
                  <TableHead className="text-center">Sẵn sàng</TableHead>
                  <TableHead>Bảo trì tiếp</TableHead>
                  <TableHead className="text-right">Giá mua</TableHead>
                  <TableHead className="text-right">KH/tháng</TableHead>
                  <TableHead className="text-right">Vay còn lại</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {machines?.map((m) => {
                  const ps = PROD_STATUS[m.status] ?? { label: m.status, cls: "bg-gray-100 text-gray-600" };
                  const ms = MACHINE_STATUS_OPTS.find(o => o.value === m.machineStatus);
                  const msCls = MACHINE_STATUS_CLS[m.machineStatus ?? ""] ?? "bg-gray-100 text-gray-500";
                  const pp = Number(m.purchasePrice ?? 0);
                  const uly = Number(m.usefulLifeYears ?? 10);
                  const mdep = m.monthlyDepreciation != null ? Number(m.monthlyDepreciation) : (uly > 0 ? pp / uly / 12 : 0);
                  return (
                    <TableRow key={m.id}>
                      <TableCell>
                        <div className="font-mono font-medium text-sm">{m.code}</div>
                        {m.qrCode && <div className="text-xs text-muted-foreground font-mono">{m.qrCode}</div>}
                      </TableCell>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell>{m.tonnage}T</TableCell>
                      <TableCell><Badge className={ps.cls}>{ps.label}</Badge></TableCell>
                      <TableCell>
                        {m.machineStatus ? (
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${msCls}`}>
                            {ms?.label ?? m.machineStatus}
                            <MaintenanceAlert m={m} />
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell>{m.location ?? "—"}</TableCell>
                      <TableCell className="text-center text-sm">
                        {m.cycleTimeStandard != null ? (
                          <span>
                            <span className="text-muted-foreground">{m.cycleTimeStandard}s</span>
                            {m.cycleTimeActual != null && (
                              <span className={`ml-1 text-xs ${Number(m.cycleTimeActual) > Number(m.cycleTimeStandard) ? "text-red-500" : "text-green-600"}`}>
                                → {m.cycleTimeActual}s
                              </span>
                            )}
                          </span>
                        ) : "—"}
                      </TableCell>
                      <TableCell className="text-center">{m.cavity ?? "—"}</TableCell>
                      <TableCell className="text-center"><OeeBadge value={m.oee} /></TableCell>
                      <TableCell className="text-center"><OeeBadge value={m.availability} /></TableCell>
                      <TableCell>
                        {m.nextMaintenanceDate ? (
                          <div className="text-xs">
                            {m.nextMaintenanceDate}
                            <MaintenanceAlert m={m} />
                          </div>
                        ) : "—"}
                      </TableCell>
                      <TableCell className="text-right text-sm">{fmt(pp)} đ</TableCell>
                      <TableCell className="text-right text-sm">{fmt(Math.round(mdep))} đ</TableCell>
                      <TableCell className="text-right text-sm">
                        {m.remainingLoan != null ? `${fmt(Number(m.remainingLoan))} đ` : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(m.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {(!machines || machines.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật thông tin máy" : "Thêm máy mới"}</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="basic">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="basic">Cơ bản</TabsTrigger>
              <TabsTrigger value="cycle">Chu kỳ & OEE</TabsTrigger>
              <TabsTrigger value="maintenance">Bảo trì</TabsTrigger>
              <TabsTrigger value="finance">Tài chính</TabsTrigger>
            </TabsList>

            {/* Tab 1: Basic */}
            <TabsContent value="basic" className="space-y-3 mt-3">
              <div className="grid grid-cols-2 gap-3">
                <F label="Mã máy *">
                  <Input value={form.code} onChange={e => setF("code")(e.target.value)} placeholder="M160-01" />
                </F>
                <F label="Tên máy *">
                  <Input value={form.name} onChange={e => setF("name")(e.target.value)} />
                </F>
                <F label="Lực ép (Tấn)">
                  <Select value={form.tonnage} onValueChange={setF("tonnage")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[60,80,110,160,200,260,350,500,650,850].map(t => (
                        <SelectItem key={t} value={String(t)}>{t} Tấn</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </F>
                <F label="Vị trí (Xưởng / Hàng)">
                  <Input value={form.location} onChange={e => setF("location")(e.target.value)} placeholder="Xưởng A - Hàng 1" />
                </F>
                <F label="Trạng thái sản xuất">
                  <Select value={form.status} onValueChange={setF("status")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="idle">Chờ</SelectItem>
                      <SelectItem value="running">Đang chạy</SelectItem>
                      <SelectItem value="stopped">Dừng</SelectItem>
                      <SelectItem value="maintenance">Bảo trì</SelectItem>
                    </SelectContent>
                  </Select>
                </F>
                <F label="Tình trạng máy">
                  <Select value={form.machineStatus || "good"} onValueChange={setF("machineStatus")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {MACHINE_STATUS_OPTS.map(o => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </F>
                <F label="Mã QR máy">
                  <Input value={form.qrCode} onChange={e => setF("qrCode")(e.target.value)} placeholder="QR-M160-01" className="font-mono" />
                </F>
              </div>
            </TabsContent>

            {/* Tab 2: Cycle Time & OEE */}
            <TabsContent value="cycle" className="space-y-3 mt-3">
              <p className="text-xs text-muted-foreground">Thông số kỹ thuật và chỉ số hiệu suất tổng thể (OEE)</p>
              <div className="grid grid-cols-3 gap-3">
                <F label="Chu kỳ tiêu chuẩn (giây)">
                  <Input type="number" value={form.cycleTimeStandard} onChange={e => setF("cycleTimeStandard")(e.target.value)} placeholder="30" />
                </F>
                <F label="Chu kỳ thực tế (giây)">
                  <Input type="number" value={form.cycleTimeActual} onChange={e => setF("cycleTimeActual")(e.target.value)} placeholder="32" />
                </F>
                <F label="Số cavity (khuôn)">
                  <Input type="number" value={form.cavity} onChange={e => setF("cavity")(e.target.value)} placeholder="1" />
                </F>
              </div>
              {form.cycleTimeStandard && form.cycleTimeActual && (
                <div className="p-2 bg-muted rounded text-sm">
                  Hiệu suất chu kỳ: <strong>{(Number(form.cycleTimeStandard) / Number(form.cycleTimeActual) * 100).toFixed(1)}%</strong>
                  {Number(form.cycleTimeActual) > Number(form.cycleTimeStandard) && (
                    <span className="text-red-500 ml-2">⚠ Chu kỳ thực vượt tiêu chuẩn</span>
                  )}
                </div>
              )}
              <Separator />
              <p className="text-xs font-semibold text-muted-foreground">Chỉ số OEE lưu trữ (% — tháng gần nhất)</p>
              <div className="grid grid-cols-2 gap-3">
                <F label="OEE tổng (%)">
                  <Input type="number" step="0.1" min="0" max="100" value={form.oee} onChange={e => setF("oee")(e.target.value)} placeholder="75.0" />
                </F>
                <F label="Khả dụng — Availability (%)">
                  <Input type="number" step="0.1" min="0" max="100" value={form.availability} onChange={e => setF("availability")(e.target.value)} placeholder="90.0" />
                </F>
                <F label="Hiệu suất — Performance (%)">
                  <Input type="number" step="0.1" min="0" max="100" value={form.performance} onChange={e => setF("performance")(e.target.value)} placeholder="85.0" />
                </F>
                <F label="Chất lượng — Quality Rate (%)">
                  <Input type="number" step="0.1" min="0" max="100" value={form.qualityRate} onChange={e => setF("qualityRate")(e.target.value)} placeholder="98.0" />
                </F>
              </div>
              {form.availability && form.performance && form.qualityRate && (
                <div className="p-2 bg-muted rounded text-sm">
                  OEE tính toán: <strong className="text-blue-700">
                    {(Number(form.availability)/100 * Number(form.performance)/100 * Number(form.qualityRate)/100 * 100).toFixed(1)}%
                  </strong>
                  <span className="text-muted-foreground ml-2">(= A × P × Q)</span>
                </div>
              )}
            </TabsContent>

            {/* Tab 3: Maintenance */}
            <TabsContent value="maintenance" className="space-y-3 mt-3">
              <p className="text-xs text-muted-foreground">Lịch bảo trì và lịch sử sự cố</p>
              <div className="grid grid-cols-2 gap-3">
                <F label="Ngày bảo trì gần nhất">
                  <Input type="date" value={form.lastMaintenanceDate} onChange={e => setF("lastMaintenanceDate")(e.target.value)} />
                </F>
                <F label="Ngày bảo trì tiếp theo">
                  <Input type="date" value={form.nextMaintenanceDate} onChange={e => setF("nextMaintenanceDate")(e.target.value)} />
                </F>
                <F label="Chu kỳ bảo trì (ngày)">
                  <Input type="number" value={form.maintenanceCycleDays} onChange={e => setF("maintenanceCycleDays")(e.target.value)} placeholder="90" />
                </F>
                <F label="Số lần hỏng hóc">
                  <Input type="number" value={form.breakdownCount} onChange={e => setF("breakdownCount")(e.target.value)} placeholder="0" />
                </F>
                <F label="Tổng giờ ngừng máy (giờ)">
                  <Input type="number" step="0.5" value={form.downtimeHours} onChange={e => setF("downtimeHours")(e.target.value)} placeholder="0" />
                </F>
              </div>
              {form.lastMaintenanceDate && form.maintenanceCycleDays && (
                <div className="p-2 bg-muted rounded text-sm">
                  Bảo trì tiếp theo (tính từ lần cuối):{" "}
                  <strong>{(() => {
                    const d = new Date(form.lastMaintenanceDate);
                    d.setDate(d.getDate() + Number(form.maintenanceCycleDays));
                    return d.toLocaleDateString("vi-VN");
                  })()}</strong>
                </div>
              )}
            </TabsContent>

            {/* Tab 4: Finance */}
            <TabsContent value="finance" className="space-y-3 mt-3">
              <p className="text-xs text-muted-foreground">Thông tin tài chính, vay vốn và khấu hao</p>
              <div className="grid grid-cols-2 gap-3">
                <F label="Giá mua (đ)">
                  <Input type="number" value={form.purchasePrice} onChange={e => setF("purchasePrice")(e.target.value)} />
                </F>
                <F label="Ngày mua">
                  <Input type="date" value={form.purchaseDate} onChange={e => setF("purchaseDate")(e.target.value)} />
                </F>
                <F label="Thời gian sử dụng (năm)">
                  <Input type="number" min="1" value={form.usefulLifeYears} onChange={e => setF("usefulLifeYears")(e.target.value)} />
                </F>
                <F label="Phương pháp khấu hao">
                  <Select value={form.depreciationMethod} onValueChange={setF("depreciationMethod")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="straight_line">Đường thẳng</SelectItem>
                    </SelectContent>
                  </Select>
                </F>
              </div>
              {Number(form.purchasePrice) > 0 && Number(form.usefulLifeYears) > 0 && (
                <div className="p-2 bg-blue-50 rounded text-sm text-blue-800">
                  KH hàng tháng (tính toán): <strong>{fmt(calcMonthlyDep())} đ</strong>
                </div>
              )}
              <Separator />
              <p className="text-xs font-semibold text-muted-foreground">Khấu hao lưu trữ</p>
              <div className="grid grid-cols-2 gap-3">
                <F label="Khấu hao/giờ máy (đ)">
                  <Input type="number" value={form.depreciationPerHour} onChange={e => setF("depreciationPerHour")(e.target.value)} placeholder="Tự nhập" />
                </F>
                <F label="Khấu hao hàng tháng (đ)">
                  <Input type="number" value={form.monthlyDepreciation} onChange={e => setF("monthlyDepreciation")(e.target.value)} placeholder="Tự nhập" />
                </F>
                <F label="Chi phí máy/giờ (đ)">
                  <Input type="number" value={form.costPerHour} onChange={e => setF("costPerHour")(e.target.value)} />
                </F>
              </div>
              <Separator />
              <p className="text-xs font-semibold text-muted-foreground">Vay mua máy</p>
              <div className="grid grid-cols-3 gap-3">
                <F label="Số tiền vay (đ)">
                  <Input type="number" value={form.loanAmount} onChange={e => setF("loanAmount")(e.target.value)} placeholder="0" />
                </F>
                <F label="Trả hàng tháng (đ)">
                  <Input type="number" value={form.monthlyPayment} onChange={e => setF("monthlyPayment")(e.target.value)} placeholder="0" />
                </F>
                <F label="Còn lại phải trả (đ)">
                  <Input type="number" value={form.remainingLoan} onChange={e => setF("remainingLoan")(e.target.value)} placeholder="0" />
                </F>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editId ? "Lưu thay đổi" : "Thêm máy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xác nhận xóa máy</DialogTitle></DialogHeader>
          <p className="text-sm">Bạn có chắc muốn xóa máy này? Thao tác không thể hoàn tác.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={deleteMut.isPending}>Xóa máy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
