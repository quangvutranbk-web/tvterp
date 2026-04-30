import { useState, useRef, useEffect } from "react";
import {
  useListReturnExchanges, useCreateReturnExchange, useUpdateReturnExchange,
  useDeleteReturnExchange, useGetReturnExchangeDashboard,
  type ReturnExchange as ReturnExchangeRow,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
  Plus, Pencil, Trash2, Printer, RotateCcw, PackageCheck, AlertTriangle,
  ArrowRightLeft, Clock, CheckCircle2, XCircle, Truck,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";

// ─── Constants ──────────────────────────────────────────────────────────────
const REASON_TYPES = [
  { value: "NG", label: "NG (Hàng lỗi)" },
  { value: "Giao thiếu", label: "Giao thiếu" },
  { value: "Giao sai hàng", label: "Giao sai hàng" },
  { value: "Đổi hàng", label: "Đổi hàng" },
  { value: "Khác", label: "Khác" },
];

const STATUS_OPTIONS = [
  { value: "draft", label: "Nháp" },
  { value: "waiting_qc", label: "Chờ QC kiểm tra" },
  { value: "approved", label: "Đã duyệt" },
  { value: "scrap_received", label: "Đã nhập phế" },
  { value: "replacement_planned", label: "Đã lên kế hoạch bù" },
  { value: "replacement_delivered", label: "Đã giao bù" },
  { value: "closed", label: "Đã đóng" },
  { value: "cancelled", label: "Đã hủy" },
];

const DELIVERY_STATUS_OPTIONS = [
  { value: "pending", label: "Chờ giao" },
  { value: "in_transit", label: "Đang vận chuyển" },
  { value: "delivered", label: "Đã giao" },
];

// ─── Badges ──────────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const opt = STATUS_OPTIONS.find((o) => o.value === status);
  const cls =
    status === "closed" ? "bg-green-100 text-green-700" :
    status === "approved" ? "bg-blue-100 text-blue-700" :
    status === "replacement_delivered" ? "bg-teal-100 text-teal-700" :
    status === "cancelled" ? "bg-gray-200 text-gray-600" :
    status === "scrap_received" ? "bg-red-100 text-red-700" :
    status === "waiting_qc" ? "bg-yellow-100 text-yellow-700" :
    "bg-orange-100 text-orange-700";
  return <Badge className={cls}>{opt?.label ?? status}</Badge>;
}

function ReasonBadge({ reason }: { reason: string }) {
  const cls =
    reason === "NG" ? "bg-red-100 text-red-700" :
    reason === "Giao thiếu" ? "bg-amber-100 text-amber-700" :
    reason === "Giao sai hàng" ? "bg-orange-100 text-orange-700" :
    "bg-blue-100 text-blue-700";
  return <Badge className={cls}>{reason}</Badge>;
}

// ─── QR Canvas ───────────────────────────────────────────────────────────────
function QrCanvas({ value, size = 100 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current && value) {
      QRCode.toCanvas(ref.current, value, { width: size, margin: 1 }).catch(() => {});
    }
  }, [value, size]);
  return <canvas ref={ref} />;
}

// ─── KPI Card ────────────────────────────────────────────────────────────────
function KpiCard({ title, value, icon: Icon, color, alert }: {
  title: string; value: number; icon: React.ComponentType<{ className?: string }>; color: string; alert?: boolean;
}) {
  return (
    <Card className={alert && value > 0 ? "border-orange-300" : ""}>
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`p-3 rounded-lg ${color}`}><Icon className="h-5 w-5 text-white" /></div>
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className={`text-2xl font-bold ${alert && value > 0 ? "text-orange-600" : ""}`}>{value.toLocaleString()}</p>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Form Type ────────────────────────────────────────────────────────────────
type Form = {
  returnNo: string; customerName: string; customerPO: string;
  originalDeliveryNo: string; originalSalesOrderNo: string;
  productName: string; internalProductCode: string; customerProductCode: string;
  returnQty: string; replacementQty: string; reasonType: string;
  reasonDescription: string; returnDate: string; status: string;
  responsiblePerson: string; approvedBy: string; note: string;
  replacementDeliveryNo: string; replacementDeliveryDate: string; replacementDeliveryStatus: string;
  hasCustomerSystem: boolean; customerSystemDocNo: string; deliveryNoteTemplateType: string;
  deliveryAddress: string; preparedBy: string; deliveredBy: string;
};

const blank: Form = {
  returnNo: "", customerName: "", customerPO: "",
  originalDeliveryNo: "", originalSalesOrderNo: "",
  productName: "", internalProductCode: "", customerProductCode: "",
  returnQty: "0", replacementQty: "0", reasonType: "NG",
  reasonDescription: "", returnDate: "", status: "draft",
  responsiblePerson: "", approvedBy: "", note: "",
  replacementDeliveryNo: "", replacementDeliveryDate: "", replacementDeliveryStatus: "pending",
  hasCustomerSystem: false, customerSystemDocNo: "", deliveryNoteTemplateType: "tvt",
  deliveryAddress: "", preparedBy: "", deliveredBy: "",
};

// ─── Print Modal ─────────────────────────────────────────────────────────────
function PrintModal({ record, open, onClose }: { record: ReturnExchangeRow | null; open: boolean; onClose: () => void }) {
  const printRef = useRef<HTMLDivElement>(null);

  function handlePrint() {
    if (!printRef.current) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`
      <!DOCTYPE html><html><head><title>Phiếu Đổi Trả ${record?.returnNo ?? ""}</title>
      <style>
        body { font-family: Arial, sans-serif; font-size: 12px; margin: 20px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; }
        td, th { border: 1px solid #333; padding: 4px 8px; }
        th { background: #f0f0f0; text-align: left; }
        .header { text-align: center; margin-bottom: 16px; }
        .title { font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 12px 0; }
        .label { font-weight: bold; color: #555; }
        .sign-row { display: flex; justify-content: space-between; margin-top: 32px; }
        .sign-box { text-align: center; min-width: 140px; }
        .sign-line { border-top: 1px solid #000; margin-top: 48px; padding-top: 4px; font-size: 11px; }
        .qr { float: right; margin: 0 0 8px 8px; }
        @media print { button { display: none; } }
      </style></head><body>
      ${printRef.current.innerHTML}
      </body></html>
    `);
    w.document.close();
    w.focus();
    setTimeout(() => { w.print(); }, 300);
  }

  if (!record) return null;
  const today = new Date().toLocaleDateString("vi-VN");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Phiếu giao hàng đổi trả — {record.returnNo}</DialogTitle>
        </DialogHeader>

        <div ref={printRef} className="text-sm space-y-3 font-sans">
          <div className="text-center">
            <div className="font-bold text-lg uppercase">Thiên Việt Thanh</div>
            <div className="text-gray-500 text-xs">Nhà máy Ép nhựa</div>
            <Separator className="my-2" />
            <div className="font-bold text-base uppercase tracking-wide">Phiếu giao hàng đổi trả</div>
          </div>

          <div className="flex justify-between items-start">
            <div className="space-y-1 flex-1">
              <div><span className="font-semibold">Số phiếu:</span> {record.returnNo}</div>
              <div><span className="font-semibold">Phiếu GH gốc:</span> {record.originalDeliveryNo ?? "—"}</div>
              <div><span className="font-semibold">Số PO:</span> {record.customerPO ?? "—"}</div>
              <div><span className="font-semibold">Khách hàng:</span> {record.customerName ?? "—"}</div>
              <div><span className="font-semibold">Địa chỉ giao:</span> {record.deliveryAddress ?? "—"}</div>
              {record.hasCustomerSystem && record.customerSystemDocNo && (
                <div><span className="font-semibold">Số chứng từ KH:</span> {record.customerSystemDocNo}</div>
              )}
              <div><span className="font-semibold">Ngày lập:</span> {today}</div>
            </div>
            <div className="ml-4">
              <QrCanvas value={JSON.stringify({ returnNo: record.returnNo, deliveryNo: record.originalDeliveryNo })} size={90} />
              <div className="text-xs text-center mt-1 text-gray-500">QR Phiếu đổi trả</div>
            </div>
          </div>

          <table className="w-full text-xs border-collapse border border-gray-300 mt-2">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 p-2">Mã nội bộ</th>
                <th className="border border-gray-300 p-2">Mã KH</th>
                <th className="border border-gray-300 p-2">Tên sản phẩm</th>
                <th className="border border-gray-300 p-2 text-right">SL trả về</th>
                <th className="border border-gray-300 p-2 text-right">SL bù</th>
                <th className="border border-gray-300 p-2">Lý do</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-300 p-2">{record.internalProductCode ?? "—"}</td>
                <td className="border border-gray-300 p-2">{record.customerProductCode ?? "—"}</td>
                <td className="border border-gray-300 p-2">{record.productName ?? "—"}</td>
                <td className="border border-gray-300 p-2 text-right font-semibold">{record.returnQty.toLocaleString()}</td>
                <td className="border border-gray-300 p-2 text-right font-semibold">{record.replacementQty.toLocaleString()}</td>
                <td className="border border-gray-300 p-2">{record.reasonType}</td>
              </tr>
            </tbody>
          </table>

          {record.reasonDescription && (
            <div className="border border-gray-200 rounded p-2 bg-gray-50">
              <span className="font-semibold">Mô tả lý do: </span>{record.reasonDescription}
            </div>
          )}

          {record.note && (
            <div>
              <span className="font-semibold">Ghi chú: </span>{record.note}
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 mt-6 text-center text-xs">
            <div>
              <div className="font-semibold mb-1">Người lập phiếu</div>
              <div className="h-12 border-b border-gray-400 mb-1" />
              <div>{record.preparedBy ?? "........................"}</div>
            </div>
            <div>
              <div className="font-semibold mb-1">Người giao hàng</div>
              <div className="h-12 border-b border-gray-400 mb-1" />
              <div>{record.deliveredBy ?? "........................"}</div>
            </div>
            <div>
              <div className="font-semibold mb-1">Khách hàng xác nhận</div>
              <div className="h-12 border-b border-gray-400 mb-1" />
              <div className="text-gray-400">(Ký, ghi rõ họ tên)</div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button onClick={handlePrint}>
            <Printer className="h-4 w-4 mr-2" /> In phiếu
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function ReturnExchange() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("__all__");
  const [filterReason, setFilterReason] = useState("__all__");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [printRecord, setPrintRecord] = useState<ReturnExchangeRow | null>(null);

  const { data: dashboard } = useGetReturnExchangeDashboard({ query: {} as any });
  const { data: rows = [], isLoading } = useListReturnExchanges(
    {
      status: filterStatus !== "__all__" ? filterStatus : undefined,
      reasonType: filterReason !== "__all__" ? filterReason : undefined,
    },
    { query: {} as any }
  );

  const createMut = useCreateReturnExchange();
  const updateMut = useUpdateReturnExchange();
  const deleteMut = useDeleteReturnExchange();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["/api/return-exchange"] });
  }

  function openCreate() {
    const today = new Date().toISOString().slice(0, 10);
    const n = ((rows.length ?? 0) + 1).toString().padStart(3, "0");
    setForm({ ...blank, returnNo: `RE-2026-${n}`, returnDate: today });
    setEditId(null);
    setOpen(true);
  }

  function openEdit(row: ReturnExchangeRow) {
    setForm({
      returnNo: row.returnNo,
      customerName: row.customerName ?? "",
      customerPO: row.customerPO ?? "",
      originalDeliveryNo: row.originalDeliveryNo ?? "",
      originalSalesOrderNo: row.originalSalesOrderNo ?? "",
      productName: row.productName ?? "",
      internalProductCode: row.internalProductCode ?? "",
      customerProductCode: row.customerProductCode ?? "",
      returnQty: row.returnQty.toString(),
      replacementQty: row.replacementQty.toString(),
      reasonType: row.reasonType,
      reasonDescription: row.reasonDescription ?? "",
      returnDate: row.returnDate ?? "",
      status: row.status,
      responsiblePerson: row.responsiblePerson ?? "",
      approvedBy: row.approvedBy ?? "",
      note: row.note ?? "",
      replacementDeliveryNo: row.replacementDeliveryNo ?? "",
      replacementDeliveryDate: row.replacementDeliveryDate ?? "",
      replacementDeliveryStatus: row.replacementDeliveryStatus ?? "pending",
      hasCustomerSystem: row.hasCustomerSystem,
      customerSystemDocNo: row.customerSystemDocNo ?? "",
      deliveryNoteTemplateType: row.deliveryNoteTemplateType,
      deliveryAddress: row.deliveryAddress ?? "",
      preparedBy: row.preparedBy ?? "",
      deliveredBy: row.deliveredBy ?? "",
    });
    setEditId(row.id);
    setOpen(true);
  }

  function f(field: keyof Form) {
    return (v: string) => setForm((p) => ({ ...p, [field]: v }));
  }

  async function handleSave() {
    const payload = {
      returnNo: form.returnNo,
      customerName: form.customerName || null,
      customerPO: form.customerPO || null,
      originalDeliveryNo: form.originalDeliveryNo || null,
      originalSalesOrderNo: form.originalSalesOrderNo || null,
      productName: form.productName || null,
      internalProductCode: form.internalProductCode || null,
      customerProductCode: form.customerProductCode || null,
      returnQty: Number(form.returnQty),
      replacementQty: Number(form.replacementQty),
      reasonType: form.reasonType,
      reasonDescription: form.reasonDescription || null,
      returnDate: form.returnDate || null,
      status: form.status,
      responsiblePerson: form.responsiblePerson || null,
      approvedBy: form.approvedBy || null,
      note: form.note || null,
      replacementDeliveryNo: form.replacementDeliveryNo || null,
      replacementDeliveryDate: form.replacementDeliveryDate || null,
      replacementDeliveryStatus: form.replacementDeliveryStatus || null,
      hasCustomerSystem: form.hasCustomerSystem,
      customerSystemDocNo: form.customerSystemDocNo || null,
      deliveryNoteTemplateType: form.deliveryNoteTemplateType,
      deliveryAddress: form.deliveryAddress || null,
      preparedBy: form.preparedBy || null,
      deliveredBy: form.deliveredBy || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật phiếu đổi trả" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã tạo phiếu đổi trả mới" });
      }
      invalidate();
      setOpen(false);
    } catch {
      toast({ title: "Lỗi lưu dữ liệu", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync({ id: deleteId });
      toast({ title: "Đã xóa phiếu đổi trả" });
      invalidate();
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
    setDeleteId(null);
  }

  const d = dashboard ?? {
    total: 0, ngReturns: 0, shortageReturns: 0,
    replacementQtyTotal: 0, scrapQtyTotal: 0, openReturns: 0,
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Quản lý Đổi trả hàng</h1>
          <p className="text-sm text-muted-foreground">Theo dõi đổi trả, phân loại lý do, xuất hàng bù và in phiếu giao hàng</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Tạo phiếu đổi trả
        </Button>
      </div>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard title="Tổng phiếu đổi trả" value={d.total} icon={ArrowRightLeft} color="bg-blue-500" />
        <KpiCard title="Đổi trả do NG" value={d.ngReturns} icon={AlertTriangle} color="bg-red-500" alert />
        <KpiCard title="Đổi trả do giao thiếu" value={d.shortageReturns} icon={PackageCheck} color="bg-amber-500" />
        <KpiCard title="SL hàng bù (sp)" value={d.replacementQtyTotal} icon={Truck} color="bg-teal-500" />
        <KpiCard title="Hàng NG nhập phế (sp)" value={d.scrapQtyTotal} icon={RotateCcw} color="bg-gray-600" />
        <KpiCard title="Phiếu chưa đóng" value={d.openReturns} icon={Clock} color="bg-orange-500" alert />
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả trạng thái</SelectItem>
            {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterReason} onValueChange={setFilterReason}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tất cả lý do" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả lý do</SelectItem>
            {REASON_TYPES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số phiếu</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Lý do</TableHead>
                <TableHead className="text-right">SL trả</TableHead>
                <TableHead className="text-right">SL bù</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>GH gốc</TableHead>
                <TableHead>Phiếu GH bù</TableHead>
                <TableHead>Người PT</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">Đang tải...</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={11} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              ) : rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-sm font-medium">{row.returnNo}</TableCell>
                  <TableCell>{row.customerName ?? "—"}</TableCell>
                  <TableCell className="max-w-xs">
                    <div className="font-medium text-sm truncate">{row.productName ?? "—"}</div>
                    {row.internalProductCode && <div className="text-xs text-muted-foreground font-mono">{row.internalProductCode}</div>}
                  </TableCell>
                  <TableCell><ReasonBadge reason={row.reasonType} /></TableCell>
                  <TableCell className="text-right font-medium">{row.returnQty.toLocaleString()}</TableCell>
                  <TableCell className="text-right font-medium text-teal-700">{row.replacementQty > 0 ? row.replacementQty.toLocaleString() : "—"}</TableCell>
                  <TableCell><StatusBadge status={row.status} /></TableCell>
                  <TableCell className="font-mono text-xs">{row.originalDeliveryNo ?? "—"}</TableCell>
                  <TableCell>
                    {row.replacementDeliveryNo ? (
                      <div>
                        <div className="font-mono text-xs">{row.replacementDeliveryNo}</div>
                        {row.replacementDeliveryStatus && (
                          <Badge variant="outline" className="text-xs mt-1">
                            {DELIVERY_STATUS_OPTIONS.find((o) => o.value === row.replacementDeliveryStatus)?.label ?? row.replacementDeliveryStatus}
                          </Badge>
                        )}
                      </div>
                    ) : "—"}
                  </TableCell>
                  <TableCell>{row.responsiblePerson ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" title="In phiếu GH đổi trả" onClick={() => setPrintRecord(row)}>
                        <Printer className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(row)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-500" onClick={() => setDeleteId(row.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Scrap info banner */}
      {rows.some((r) => r.linkedScrapLotNo) && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-3">
            <p className="text-sm text-red-700 font-medium">
              Các phiếu NG đã nhập phế: {rows.filter((r) => r.linkedScrapLotNo).map((r) => `${r.returnNo} → ${r.linkedScrapLotNo}`).join(" | ")}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật phiếu đổi trả" : "Tạo phiếu đổi trả mới"}</DialogTitle>
          </DialogHeader>

          <Tabs defaultValue="basic">
            <TabsList>
              <TabsTrigger value="basic">Thông tin chung</TabsTrigger>
              <TabsTrigger value="replacement">Giao bù hàng</TabsTrigger>
              <TabsTrigger value="note">Phiếu giao hàng</TabsTrigger>
            </TabsList>

            {/* Tab 1: Basic Info */}
            <TabsContent value="basic" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Số phiếu đổi trả *</Label>
                  <Input value={form.returnNo} onChange={(e) => f("returnNo")(e.target.value)} />
                </div>
                <div>
                  <Label>Ngày trả</Label>
                  <Input type="date" value={form.returnDate} onChange={(e) => f("returnDate")(e.target.value)} />
                </div>
                <div>
                  <Label>Tên khách hàng</Label>
                  <Input value={form.customerName} onChange={(e) => f("customerName")(e.target.value)} />
                </div>
                <div>
                  <Label>Số PO khách hàng</Label>
                  <Input value={form.customerPO} onChange={(e) => f("customerPO")(e.target.value)} />
                </div>
                <div>
                  <Label>Số phiếu giao hàng gốc</Label>
                  <Input value={form.originalDeliveryNo} onChange={(e) => f("originalDeliveryNo")(e.target.value)} placeholder="DLV-2026-..." />
                </div>
                <div>
                  <Label>Số đơn bán hàng gốc</Label>
                  <Input value={form.originalSalesOrderNo} onChange={(e) => f("originalSalesOrderNo")(e.target.value)} placeholder="SO-2026-..." />
                </div>
                <div>
                  <Label>Tên sản phẩm</Label>
                  <Input value={form.productName} onChange={(e) => f("productName")(e.target.value)} />
                </div>
                <div>
                  <Label>Mã nội bộ</Label>
                  <Input value={form.internalProductCode} onChange={(e) => f("internalProductCode")(e.target.value)} />
                </div>
                <div>
                  <Label>Mã khách hàng</Label>
                  <Input value={form.customerProductCode} onChange={(e) => f("customerProductCode")(e.target.value)} />
                </div>
                <div>
                  <Label>SL trả về (sp)</Label>
                  <Input type="number" value={form.returnQty} onChange={(e) => f("returnQty")(e.target.value)} />
                </div>
                <div>
                  <Label>SL bù hàng (sp)</Label>
                  <Input type="number" value={form.replacementQty} onChange={(e) => f("replacementQty")(e.target.value)} />
                </div>
                <div>
                  <Label>Lý do đổi trả *</Label>
                  <Select value={form.reasonType} onValueChange={f("reasonType")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {REASON_TYPES.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Trạng thái *</Label>
                  <Select value={form.status} onValueChange={f("status")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Người phụ trách</Label>
                  <Input value={form.responsiblePerson} onChange={(e) => f("responsiblePerson")(e.target.value)} />
                </div>
                <div>
                  <Label>Người duyệt</Label>
                  <Input value={form.approvedBy} onChange={(e) => f("approvedBy")(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Mô tả lý do</Label>
                <Textarea value={form.reasonDescription} onChange={(e) => f("reasonDescription")(e.target.value)} rows={3} />
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Textarea value={form.note} onChange={(e) => f("note")(e.target.value)} rows={2} />
              </div>
              {form.reasonType === "NG" && (
                <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                  <AlertTriangle className="inline h-4 w-4 mr-1" />
                  Khi trạng thái chuyển sang <strong>"Đã nhập phế"</strong>, hệ thống sẽ tự động tạo phiếu phế liệu liên kết với phiếu đổi trả này.
                </div>
              )}
            </TabsContent>

            {/* Tab 2: Replacement Delivery */}
            <TabsContent value="replacement" className="space-y-4 mt-4">
              <p className="text-sm text-muted-foreground">Thông tin giao hàng bù cho khách hàng</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Số phiếu giao hàng bù</Label>
                  <Input value={form.replacementDeliveryNo} onChange={(e) => f("replacementDeliveryNo")(e.target.value)} placeholder="DLV-REPL-..." />
                </div>
                <div>
                  <Label>Ngày giao bù</Label>
                  <Input type="date" value={form.replacementDeliveryDate} onChange={(e) => f("replacementDeliveryDate")(e.target.value)} />
                </div>
                <div>
                  <Label>Trạng thái giao bù</Label>
                  <Select value={form.replacementDeliveryStatus || "pending"} onValueChange={f("replacementDeliveryStatus")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DELIVERY_STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Địa chỉ giao hàng</Label>
                  <Input value={form.deliveryAddress} onChange={(e) => f("deliveryAddress")(e.target.value)} />
                </div>
                <div>
                  <Label>Người lập phiếu</Label>
                  <Input value={form.preparedBy} onChange={(e) => f("preparedBy")(e.target.value)} />
                </div>
                <div>
                  <Label>Người giao hàng</Label>
                  <Input value={form.deliveredBy} onChange={(e) => f("deliveredBy")(e.target.value)} />
                </div>
              </div>
            </TabsContent>

            {/* Tab 3: Delivery Note Settings */}
            <TabsContent value="note" className="space-y-4 mt-4">
              <p className="text-sm text-muted-foreground">Cấu hình phiếu giao hàng đổi trả cho khách hàng</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Khách hàng có hệ thống riêng?</Label>
                  <Select value={form.hasCustomerSystem ? "yes" : "no"} onValueChange={(v) => setForm((p) => ({ ...p, hasCustomerSystem: v === "yes" }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no">Không — Dùng mẫu Thiên Việt Thanh</SelectItem>
                      <SelectItem value="yes">Có — Khách hàng có hệ thống riêng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Loại mẫu phiếu giao hàng</Label>
                  <Select value={form.deliveryNoteTemplateType} onValueChange={f("deliveryNoteTemplateType")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tvt">Mẫu Thiên Việt Thanh</SelectItem>
                      <SelectItem value="customer_system">Mẫu hệ thống khách hàng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {form.hasCustomerSystem && (
                  <div className="col-span-2">
                    <Label>Số chứng từ hệ thống khách hàng</Label>
                    <Input
                      value={form.customerSystemDocNo}
                      onChange={(e) => f("customerSystemDocNo")(e.target.value)}
                      placeholder="Nhập số chứng từ từ hệ thống KH..."
                    />
                  </div>
                )}
              </div>
              <div className="p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-700">
                <Printer className="inline h-4 w-4 mr-1" />
                Nhấn nút <strong>In phiếu</strong> trong bảng để xem và in phiếu giao hàng đổi trả theo mẫu Thiên Việt Thanh với mã QR tự động.
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editId ? "Lưu thay đổi" : "Tạo phiếu đổi trả"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xác nhận xóa</DialogTitle></DialogHeader>
          <p>Bạn có chắc muốn xóa phiếu đổi trả này không?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMut.isPending}>Xóa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Print Modal */}
      <PrintModal record={printRecord} open={!!printRecord} onClose={() => setPrintRecord(null)} />
    </div>
  );
}
