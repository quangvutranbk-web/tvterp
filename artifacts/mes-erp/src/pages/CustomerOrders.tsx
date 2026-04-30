import { useState, useRef } from "react";
import { useListCustomerOrders, useCreateCustomerOrder, useUpdateCustomerOrder, useDeleteCustomerOrder, useListCustomers, useImportCustomerOrders } from "@workspace/api-client-react";
import type { CustomerOrder, CustomerOrderItem } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import * as XLSX from "xlsx";

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft:               { label: "Nháp",             variant: "secondary" },
  pending:             { label: "Chờ xử lý",        variant: "outline" },
  confirmed:           { label: "Đã xác nhận",      variant: "default" },
  in_production:       { label: "Đang SX",           variant: "default" },
  in_progress:         { label: "Đang xử lý",       variant: "default" },
  partially_delivered: { label: "Giao 1 phần",      variant: "outline" },
  completed:           { label: "Hoàn thành",        variant: "default" },
  cancelled:           { label: "Đã huỷ",           variant: "destructive" },
};

const ORDER_TYPES = ["confirmed", "forecast"];
const PRIORITIES = ["low", "normal", "high", "urgent"];
const CURRENCIES = ["VND", "USD", "EUR", "JPY", "CNY"];
const PAYMENT_TERMS = ["TT 30 ngày", "TT 45 ngày", "TT 60 ngày", "L/C 60 ngày", "Tiền mặt"];
const DELIVERY_STATUSES = ["pending", "partial", "delivered", "late"];

type DeliveryScheduleItem = { deliveryDate: string; quantity: number; deliveryStatus: string };

type ItemRow = CustomerOrderItem & {
  deliverySchedule?: DeliveryScheduleItem[];
};

const emptyItem = (): ItemRow => ({
  lineNo: undefined,
  productId: undefined,
  internalProductCode: "",
  customerProductCode: "",
  productName: "",
  specification: "",
  unit: "PCS",
  quantity: 0,
  expectedDeliveryDate: "",
  unitPrice: 0,
  amount: 0,
  note: "",
  productionOrderNo: "",
  machineId: undefined,
  moldId: undefined,
  standardCycleTime: undefined,
  materialType: "",
  scrapRate: undefined,
  qcStandard: "",
  lotNo: "",
  qrTrackingCode: "",
  deliverySchedule: [],
});

const emptyForm = () => ({
  poNumber: "",
  customerOrderNo: "",
  customerCode: "",
  supplierCode: "",
  model: "",
  customerId: 0,
  customerAddress: "",
  supplierAddress: "",
  customerPhone: "",
  supplierPhone: "",
  customerContact: "",
  supplierContact: "",
  customerPO: "",
  deliveryPlace: "",
  paymentTerm: "",
  currency: "VND",
  taxRate: 0,
  orderDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
  status: "draft",
  orderType: "confirmed",
  forecastMonth: "",
  priority: "normal",
  notes: "",
  items: [] as ItemRow[],
});

type FormState = ReturnType<typeof emptyForm>;

function fmtDate(v: string | null | undefined) {
  if (!v) return "";
  return new Date(v).toLocaleDateString("vi-VN");
}

function fmtMoney(v: number | null | undefined, cur = "VND") {
  if (v == null) return "";
  return v.toLocaleString("vi-VN") + " " + cur;
}

function calcItemAmount(item: ItemRow) {
  return (item.quantity ?? 0) * (item.unitPrice ?? 0);
}

export default function CustomerOrders() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [openDialog, setOpenDialog] = useState(false);
  const [editOrder, setEditOrder] = useState<CustomerOrder | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewOrder, setViewOrder] = useState<CustomerOrder | null>(null);
  const [importDialog, setImportDialog] = useState(false);
  const [importRows, setImportRows] = useState<any[]>([]);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [expandedItemIdx, setExpandedItemIdx] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("header");
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<FormState>(emptyForm());

  const { data: orders = [], refetch } = useListCustomerOrders({});
  const { data: customers = [] } = useListCustomers({});
  const createMutation = useCreateCustomerOrder();
  const updateMutation = useUpdateCustomerOrder();
  const deleteMutation = useDeleteCustomerOrder();
  const importMutation = useImportCustomerOrders();

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === "__all__" || o.status === statusFilter;
    const q = search.toLowerCase();
    const matchSearch = !q || [o.poNumber, o.customerOrderNo, o.customerName, o.customerCode,
      ...(o.items ?? []).map((i: ItemRow) => i.internalProductCode ?? ""),
      ...(o.items ?? []).map((i: ItemRow) => i.customerProductCode ?? ""),
    ].some((s) => (s ?? "").toLowerCase().includes(q));
    return matchStatus && matchSearch;
  });

  function openCreate() {
    setForm(emptyForm());
    setEditOrder(null);
    setActiveTab("header");
    setExpandedItemIdx(null);
    setOpenDialog(true);
  }

  function openEdit(order: CustomerOrder) {
    const items: ItemRow[] = (order.items ?? []).map((i: CustomerOrderItem) => ({
      ...emptyItem(),
      ...i,
      amount: calcItemAmount({ ...emptyItem(), ...i }),
    }));
    setForm({
      poNumber: order.poNumber,
      customerOrderNo: order.customerOrderNo ?? "",
      customerCode: order.customerCode ?? "",
      supplierCode: order.supplierCode ?? "",
      model: order.model ?? "",
      customerId: order.customerId,
      customerAddress: order.customerAddress ?? "",
      supplierAddress: order.supplierAddress ?? "",
      customerPhone: order.customerPhone ?? "",
      supplierPhone: order.supplierPhone ?? "",
      customerContact: order.customerContact ?? "",
      supplierContact: order.supplierContact ?? "",
      customerPO: order.customerPO ?? "",
      deliveryPlace: order.deliveryPlace ?? "",
      paymentTerm: order.paymentTerm ?? "",
      currency: order.currency ?? "VND",
      taxRate: order.taxRate ?? 0,
      orderDate: order.orderDate ? new Date(order.orderDate).toISOString().slice(0, 10) : "",
      dueDate: order.dueDate ? new Date(order.dueDate).toISOString().slice(0, 10) : "",
      status: order.status,
      orderType: order.orderType ?? "confirmed",
      forecastMonth: order.forecastMonth ?? "",
      priority: order.priority,
      notes: order.notes ?? "",
      items,
    });
    setEditOrder(order);
    setActiveTab("header");
    setExpandedItemIdx(null);
    setOpenDialog(true);
  }

  function setField<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function updateItem(idx: number, patch: Partial<ItemRow>) {
    setForm((f) => {
      const items = f.items.map((it, i) => {
        if (i !== idx) return it;
        const updated = { ...it, ...patch };
        updated.amount = calcItemAmount(updated);
        return updated;
      });
      return { ...f, items };
    });
  }

  function addItem() {
    setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem(), lineNo: f.items.length + 1 }] }));
    setExpandedItemIdx(form.items.length);
  }

  function removeItem(idx: number) {
    setForm((f) => ({ ...f, items: f.items.filter((_, i) => i !== idx) }));
    setExpandedItemIdx(null);
  }

  function addDeliveryRow(itemIdx: number) {
    updateItem(itemIdx, {
      deliverySchedule: [
        ...(form.items[itemIdx].deliverySchedule ?? []),
        { deliveryDate: "", quantity: 0, deliveryStatus: "pending" },
      ],
    });
  }

  function updateDelivery(itemIdx: number, di: number, patch: Partial<DeliveryScheduleItem>) {
    const sched = [...(form.items[itemIdx].deliverySchedule ?? [])];
    sched[di] = { ...sched[di], ...patch };
    updateItem(itemIdx, { deliverySchedule: sched });
  }

  function removeDelivery(itemIdx: number, di: number) {
    const sched = (form.items[itemIdx].deliverySchedule ?? []).filter((_, i) => i !== di);
    updateItem(itemIdx, { deliverySchedule: sched });
  }

  const subTotal = form.items.reduce((s, i) => s + calcItemAmount(i), 0);
  const taxAmt = subTotal * ((form.taxRate ?? 0) / 100);
  const grandTotal = subTotal + taxAmt;

  async function handleSave() {
    const payload = {
      ...form,
      customerId: Number(form.customerId),
      taxRate: Number(form.taxRate),
      orderDate: new Date(form.orderDate).toISOString(),
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : new Date().toISOString(),
      items: form.items.map((it, idx) => ({
        ...it,
        lineNo: idx + 1,
        amount: calcItemAmount(it),
      })),
    };
    try {
      if (editOrder) {
        await updateMutation.mutateAsync({ id: editOrder.id, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      setOpenDialog(false);
      refetch();
    } catch (e: any) {
      alert("Lỗi: " + (e?.message ?? ""));
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteMutation.mutateAsync({ id: deleteId });
    setDeleteId(null);
    refetch();
  }

  function handleExcelImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = new Uint8Array(ev.target!.result as ArrayBuffer);
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<any>(ws);
      setImportRows(rows);
      setImportErrors([]);
      setImportSuccess(null);
    };
    reader.readAsArrayBuffer(file);
  }

  async function handleDoImport() {
    if (!importRows.length) return;
    const customerMap: Record<string, number> = {};
    customers.forEach((c) => { customerMap[c.name] = c.id; });

    const rows = importRows.map((r: any) => ({
      poNumber: r["Số PO hệ thống"] ?? r["poNumber"] ?? `PO-IMP-${Date.now()}`,
      customerOrderNo: r["Số PO khách hàng"] ?? r["customerOrderNo"] ?? null,
      customerId: customerMap[r["Khách hàng"] ?? ""] ?? customers[0]?.id ?? 1,
      customerCode: r["Mã KH"] ?? null,
      supplierCode: r["Mã NCC"] ?? null,
      model: r["Model"] ?? null,
      customerContact: r["Người liên hệ KH"] ?? null,
      customerPhone: r["Điện thoại KH"] ?? null,
      paymentTerm: r["Điều kiện TT"] ?? null,
      deliveryPlace: r["Địa điểm giao"] ?? null,
      currency: r["Đồng tiền"] ?? "VND",
      taxRate: Number(r["Thuế (%)"] ?? 0),
      orderDate: new Date().toISOString(),
      dueDate: new Date().toISOString(),
      status: r["Trạng thái"] ?? "draft",
      orderType: "confirmed",
      priority: r["Ưu tiên"] ?? "normal",
      notes: r["Ghi chú"] ?? null,
      items: [] as any[],
    }));

    try {
      const res = await importMutation.mutateAsync({ data: { rows } });
      setImportSuccess(`Đã nhập ${res.imported} đơn hàng.`);
      setImportErrors(res.errors ?? []);
      refetch();
    } catch (e: any) {
      setImportErrors([e.message]);
    }
  }

  function downloadTemplate() {
    const headers = ["Số PO hệ thống","Số PO khách hàng","Khách hàng","Mã KH","Mã NCC","Model","Người liên hệ KH","Điện thoại KH","Trạng thái","Ưu tiên","Đồng tiền","Thuế (%)","Điều kiện TT","Địa điểm giao","Ghi chú"];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu");
    XLSX.writeFile(wb, "mau-don-hang.xlsx");
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Đơn hàng khách hàng</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setImportDialog(true)}>Nhập Excel</Button>
          <Button variant="outline" onClick={() => window.open("/api/customer-orders/export")}>Xuất Excel</Button>
          <Button onClick={openCreate}>+ Tạo đơn hàng</Button>
        </div>
      </div>

      <div className="flex gap-3">
        <Input
          className="max-w-xs"
          placeholder="Tìm theo PO, mã SP, khách hàng…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Số PO</TableHead>
              <TableHead>PO khách hàng</TableHead>
              <TableHead>Mã KH</TableHead>
              <TableHead>Khách hàng</TableHead>
              <TableHead>Model</TableHead>
              <TableHead>Ngày đặt</TableHead>
              <TableHead>Hạn giao</TableHead>
              <TableHead>Đ.tiền</TableHead>
              <TableHead className="text-right">Tổng tiền</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ưu tiên</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Chưa có đơn hàng</TableCell></TableRow>
            )}
            {filtered.map((o) => {
              const st = STATUS_LABELS[o.status] ?? { label: o.status, variant: "secondary" as const };
              return (
                <TableRow key={o.id} className="cursor-pointer hover:bg-muted/30" onClick={() => setViewOrder(o)}>
                  <TableCell className="font-mono text-sm">{o.poNumber}</TableCell>
                  <TableCell className="text-sm">{o.customerOrderNo ?? ""}</TableCell>
                  <TableCell className="text-sm">{o.customerCode ?? ""}</TableCell>
                  <TableCell>{o.customerName}</TableCell>
                  <TableCell className="text-sm">{o.model ?? ""}</TableCell>
                  <TableCell className="text-sm">{fmtDate(o.orderDate)}</TableCell>
                  <TableCell className="text-sm">{fmtDate(o.dueDate)}</TableCell>
                  <TableCell className="text-sm">{o.currency ?? "VND"}</TableCell>
                  <TableCell className="text-right font-medium">{fmtMoney(o.totalAmount, o.currency ?? "VND")}</TableCell>
                  <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                  <TableCell className="text-sm">{o.priority}</TableCell>
                  <TableCell>
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button size="sm" variant="outline" onClick={() => openEdit(o)}>Sửa</Button>
                      <Button size="sm" variant="destructive" onClick={() => setDeleteId(o.id)}>Xoá</Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* ===== CREATE / EDIT DIALOG ===== */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editOrder ? "Sửa đơn hàng" : "Tạo đơn hàng mới"}</DialogTitle>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-2">
            <TabsList className="grid grid-cols-4 w-full">
              <TabsTrigger value="header">Thông tin PO</TabsTrigger>
              <TabsTrigger value="items">Mặt hàng ({form.items.length})</TabsTrigger>
              <TabsTrigger value="delivery">Lịch giao hàng</TabsTrigger>
              <TabsTrigger value="finance">Tài chính</TabsTrigger>
            </TabsList>

            {/* TAB 1: HEADER */}
            <TabsContent value="header" className="space-y-4 pt-3">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Số PO hệ thống *</Label>
                  <Input value={form.poNumber} onChange={(e) => setField("poNumber", e.target.value)} placeholder="VD: PO-2024-001" />
                </div>
                <div className="space-y-1">
                  <Label>Số PO khách hàng</Label>
                  <Input value={form.customerOrderNo} onChange={(e) => setField("customerOrderNo", e.target.value)} placeholder="VD: STO-20240501" />
                </div>
                <div className="space-y-1">
                  <Label>Khách hàng *</Label>
                  <Select value={String(form.customerId || "__none__")} onValueChange={(v) => setField("customerId", v === "__none__" ? 0 : Number(v))}>
                    <SelectTrigger><SelectValue placeholder="Chọn khách hàng" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">-- Chọn --</SelectItem>
                      {customers.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Model</Label>
                  <Input value={form.model} onChange={(e) => setField("model", e.target.value)} placeholder="VD: FR-S001" />
                </div>
                <div className="space-y-1">
                  <Label>Mã khách hàng</Label>
                  <Input value={form.customerCode} onChange={(e) => setField("customerCode", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Mã nhà cung cấp</Label>
                  <Input value={form.supplierCode} onChange={(e) => setField("supplierCode", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Người liên hệ KH</Label>
                  <Input value={form.customerContact} onChange={(e) => setField("customerContact", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Điện thoại KH</Label>
                  <Input value={form.customerPhone} onChange={(e) => setField("customerPhone", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Địa chỉ khách hàng</Label>
                  <Input value={form.customerAddress} onChange={(e) => setField("customerAddress", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Địa chỉ nhà cung cấp</Label>
                  <Input value={form.supplierAddress} onChange={(e) => setField("supplierAddress", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Người liên hệ NCC</Label>
                  <Input value={form.supplierContact} onChange={(e) => setField("supplierContact", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Điện thoại NCC</Label>
                  <Input value={form.supplierPhone} onChange={(e) => setField("supplierPhone", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Số PO tham chiếu</Label>
                  <Input value={form.customerPO} onChange={(e) => setField("customerPO", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Địa điểm giao hàng</Label>
                  <Input value={form.deliveryPlace} onChange={(e) => setField("deliveryPlace", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Ngày đặt *</Label>
                  <Input type="date" value={form.orderDate} onChange={(e) => setField("orderDate", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Hạn giao *</Label>
                  <Input type="date" value={form.dueDate} onChange={(e) => setField("dueDate", e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label>Trạng thái</Label>
                  <Select value={form.status} onValueChange={(v) => setField("status", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Loại đơn hàng</Label>
                  <Select value={form.orderType} onValueChange={(v) => setField("orderType", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ORDER_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Ưu tiên</Label>
                  <Select value={form.priority} onValueChange={(v) => setField("priority", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Điều kiện thanh toán</Label>
                  <Select value={form.paymentTerm || "__none__"} onValueChange={(v) => setField("paymentTerm", v === "__none__" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="Chọn..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">-- Chọn --</SelectItem>
                      {PAYMENT_TERMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1">
                <Label>Ghi chú</Label>
                <Textarea rows={2} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
              </div>
            </TabsContent>

            {/* TAB 2: ITEMS */}
            <TabsContent value="items" className="space-y-3 pt-3">
              <div className="flex justify-end">
                <Button size="sm" onClick={addItem}>+ Thêm dòng</Button>
              </div>
              {form.items.length === 0 && (
                <p className="text-center text-muted-foreground py-8">Chưa có mặt hàng. Nhấn "+ Thêm dòng" để bắt đầu.</p>
              )}
              {form.items.map((item, idx) => (
                <Card key={idx} className="border">
                  <CardContent className="pt-3 pb-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">Dòng {idx + 1}</span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setExpandedItemIdx(expandedItemIdx === idx ? null : idx)}>
                          {expandedItemIdx === idx ? "Thu gọn" : "Kế hoạch SX ▼"}
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => removeItem(idx)}>Xoá</Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div className="space-y-1">
                        <Label className="text-xs">Mã SP nội bộ</Label>
                        <Input className="h-8 text-sm" value={item.internalProductCode ?? ""} onChange={(e) => updateItem(idx, { internalProductCode: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Mã SP khách hàng</Label>
                        <Input className="h-8 text-sm" value={item.customerProductCode ?? ""} onChange={(e) => updateItem(idx, { customerProductCode: e.target.value })} />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Tên sản phẩm</Label>
                        <Input className="h-8 text-sm" value={item.productName ?? ""} onChange={(e) => updateItem(idx, { productName: e.target.value })} />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Quy cách</Label>
                        <Input className="h-8 text-sm" value={item.specification ?? ""} onChange={(e) => updateItem(idx, { specification: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Đơn vị</Label>
                        <Input className="h-8 text-sm" value={item.unit ?? ""} onChange={(e) => updateItem(idx, { unit: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Ngày giao (dự kiến)</Label>
                        <Input type="date" className="h-8 text-sm" value={item.expectedDeliveryDate ?? ""} onChange={(e) => updateItem(idx, { expectedDeliveryDate: e.target.value })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Số lượng</Label>
                        <Input type="number" className="h-8 text-sm" value={item.quantity} onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Đơn giá</Label>
                        <Input type="number" className="h-8 text-sm" value={item.unitPrice} onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) })} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Thành tiền</Label>
                        <Input readOnly className="h-8 text-sm bg-muted" value={calcItemAmount(item).toLocaleString("vi-VN")} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-xs">Ghi chú dòng</Label>
                        <Input className="h-8 text-sm" value={item.note ?? ""} onChange={(e) => updateItem(idx, { note: e.target.value })} />
                      </div>
                    </div>

                    {/* Production planning */}
                    {expandedItemIdx === idx && (
                      <div className="border-t pt-3 space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Kế hoạch sản xuất</p>
                        <div className="grid grid-cols-4 gap-2">
                          <div className="space-y-1">
                            <Label className="text-xs">Số LSX</Label>
                            <Input className="h-8 text-sm" value={item.productionOrderNo ?? ""} onChange={(e) => updateItem(idx, { productionOrderNo: e.target.value })} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Loại vật liệu</Label>
                            <Input className="h-8 text-sm" value={item.materialType ?? ""} onChange={(e) => updateItem(idx, { materialType: e.target.value })} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Chu kỳ chuẩn (s)</Label>
                            <Input type="number" className="h-8 text-sm" value={item.standardCycleTime ?? ""} onChange={(e) => updateItem(idx, { standardCycleTime: Number(e.target.value) })} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Tỷ lệ phế (%)</Label>
                            <Input type="number" className="h-8 text-sm" value={item.scrapRate ?? ""} onChange={(e) => updateItem(idx, { scrapRate: Number(e.target.value) })} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Tiêu chuẩn QC</Label>
                            <Input className="h-8 text-sm" value={item.qcStandard ?? ""} onChange={(e) => updateItem(idx, { qcStandard: e.target.value })} />
                          </div>
                          <div className="space-y-1">
                            <Label className="text-xs">Số lot</Label>
                            <Input className="h-8 text-sm" value={item.lotNo ?? ""} onChange={(e) => updateItem(idx, { lotNo: e.target.value })} />
                          </div>
                          <div className="col-span-2 space-y-1">
                            <Label className="text-xs">Mã QR/Tracking</Label>
                            <Input className="h-8 text-sm" value={item.qrTrackingCode ?? ""} onChange={(e) => updateItem(idx, { qrTrackingCode: e.target.value })} />
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            {/* TAB 3: DELIVERY SCHEDULE */}
            <TabsContent value="delivery" className="space-y-4 pt-3">
              {form.items.length === 0 && (
                <p className="text-center text-muted-foreground py-8">Chưa có mặt hàng. Hãy thêm mặt hàng trước.</p>
              )}
              {form.items.map((item, idx) => (
                <Card key={idx} className="border">
                  <CardContent className="pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm">
                        Dòng {idx + 1}: {item.productName || item.internalProductCode || "Chưa đặt tên"} — SL: {item.quantity}
                      </p>
                      <Button size="sm" variant="outline" onClick={() => addDeliveryRow(idx)}>+ Thêm lần giao</Button>
                    </div>
                    {(item.deliverySchedule ?? []).length === 0 && (
                      <p className="text-xs text-muted-foreground">Chưa có lịch giao hàng cho mặt hàng này.</p>
                    )}
                    {(item.deliverySchedule ?? []).map((ds, di) => (
                      <div key={di} className="grid grid-cols-4 gap-2 items-end">
                        <div className="space-y-1">
                          <Label className="text-xs">Ngày giao</Label>
                          <Input type="date" className="h-8 text-sm" value={ds.deliveryDate} onChange={(e) => updateDelivery(idx, di, { deliveryDate: e.target.value })} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Số lượng</Label>
                          <Input type="number" className="h-8 text-sm" value={ds.quantity} onChange={(e) => updateDelivery(idx, di, { quantity: Number(e.target.value) })} />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs">Trạng thái</Label>
                          <Select value={ds.deliveryStatus} onValueChange={(v) => updateDelivery(idx, di, { deliveryStatus: v })}>
                            <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {DELIVERY_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button size="sm" variant="destructive" onClick={() => removeDelivery(idx, di)}>Xoá</Button>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            {/* TAB 4: FINANCE */}
            <TabsContent value="finance" className="space-y-4 pt-3">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-1">
                  <Label>Đồng tiền</Label>
                  <Select value={form.currency} onValueChange={(v) => setField("currency", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Thuế (%)</Label>
                  <Input type="number" min={0} max={100} value={form.taxRate} onChange={(e) => setField("taxRate", Number(e.target.value))} />
                </div>
                <div className="space-y-1">
                  <Label>Điều kiện thanh toán</Label>
                  <Select value={form.paymentTerm || "__none__"} onValueChange={(v) => setField("paymentTerm", v === "__none__" ? "" : v)}>
                    <SelectTrigger><SelectValue placeholder="Chọn..." /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">-- Chọn --</SelectItem>
                      {PAYMENT_TERMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Separator />
              <div className="space-y-2 max-w-sm ml-auto text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tiền hàng:</span>
                  <span className="font-medium">{subTotal.toLocaleString("vi-VN")} {form.currency}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Thuế ({form.taxRate}%):</span>
                  <span>{taxAmt.toLocaleString("vi-VN")} {form.currency}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-base font-bold">
                  <span>Tổng cộng:</span>
                  <span>{grandTotal.toLocaleString("vi-VN")} {form.currency}</span>
                </div>
              </div>
              {form.items.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold mb-2">Chi tiết mặt hàng</p>
                  <div className="rounded border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>STT</TableHead>
                          <TableHead>Mã SP nội bộ</TableHead>
                          <TableHead>Mã SP KH</TableHead>
                          <TableHead>Tên SP</TableHead>
                          <TableHead>ĐVT</TableHead>
                          <TableHead className="text-right">SL</TableHead>
                          <TableHead className="text-right">Đơn giá</TableHead>
                          <TableHead className="text-right">Thành tiền</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {form.items.map((it, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell className="font-mono text-xs">{it.internalProductCode}</TableCell>
                            <TableCell className="font-mono text-xs">{it.customerProductCode}</TableCell>
                            <TableCell>{it.productName}</TableCell>
                            <TableCell>{it.unit}</TableCell>
                            <TableCell className="text-right">{it.quantity?.toLocaleString("vi-VN")}</TableCell>
                            <TableCell className="text-right">{it.unitPrice?.toLocaleString("vi-VN")}</TableCell>
                            <TableCell className="text-right font-medium">{calcItemAmount(it).toLocaleString("vi-VN")}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="pt-3">
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editOrder ? "Cập nhật" : "Tạo đơn hàng"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== VIEW DIALOG ===== */}
      <Dialog open={!!viewOrder} onOpenChange={() => setViewOrder(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {viewOrder && (
            <>
              <DialogHeader>
                <DialogTitle>Chi tiết đơn hàng: {viewOrder.poNumber}</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm mt-2">
                <InfoRow label="PO khách hàng" value={viewOrder.customerOrderNo} />
                <InfoRow label="Khách hàng" value={viewOrder.customerName} />
                <InfoRow label="Mã KH" value={viewOrder.customerCode} />
                <InfoRow label="Mã NCC" value={viewOrder.supplierCode} />
                <InfoRow label="Model" value={viewOrder.model} />
                <InfoRow label="Người liên hệ KH" value={viewOrder.customerContact} />
                <InfoRow label="ĐT KH" value={viewOrder.customerPhone} />
                <InfoRow label="Địa chỉ KH" value={viewOrder.customerAddress} />
                <InfoRow label="Ngày đặt" value={fmtDate(viewOrder.orderDate)} />
                <InfoRow label="Hạn giao" value={fmtDate(viewOrder.dueDate)} />
                <InfoRow label="Trạng thái" value={STATUS_LABELS[viewOrder.status]?.label ?? viewOrder.status} />
                <InfoRow label="Ưu tiên" value={viewOrder.priority} />
                <InfoRow label="Đồng tiền" value={viewOrder.currency} />
                <InfoRow label="Thuế" value={`${viewOrder.taxRate ?? 0}%`} />
                <InfoRow label="Đ.kiện TT" value={viewOrder.paymentTerm} />
                <InfoRow label="Địa điểm giao" value={viewOrder.deliveryPlace} />
                <InfoRow label="Tổng tiền" value={fmtMoney(viewOrder.totalAmount, viewOrder.currency ?? "VND")} />
                <InfoRow label="Ghi chú" value={viewOrder.notes} />
              </div>
              {(viewOrder.items ?? []).length > 0 && (
                <div className="mt-4 space-y-2">
                  <p className="font-semibold text-sm">Mặt hàng</p>
                  <div className="rounded border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>STT</TableHead>
                          <TableHead>Mã nội bộ</TableHead>
                          <TableHead>Mã KH</TableHead>
                          <TableHead>Tên SP</TableHead>
                          <TableHead>Quy cách</TableHead>
                          <TableHead>ĐVT</TableHead>
                          <TableHead className="text-right">SL</TableHead>
                          <TableHead className="text-right">Đơn giá</TableHead>
                          <TableHead className="text-right">Thành tiền</TableHead>
                          <TableHead>Ngày giao DK</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(viewOrder.items as ItemRow[]).map((it, idx) => (
                          <TableRow key={idx}>
                            <TableCell>{idx + 1}</TableCell>
                            <TableCell className="font-mono text-xs">{it.internalProductCode}</TableCell>
                            <TableCell className="font-mono text-xs">{it.customerProductCode}</TableCell>
                            <TableCell>{it.productName}</TableCell>
                            <TableCell>{it.specification}</TableCell>
                            <TableCell>{it.unit}</TableCell>
                            <TableCell className="text-right">{it.quantity?.toLocaleString("vi-VN")}</TableCell>
                            <TableCell className="text-right">{it.unitPrice?.toLocaleString("vi-VN")}</TableCell>
                            <TableCell className="text-right font-medium">{calcItemAmount(it).toLocaleString("vi-VN")}</TableCell>
                            <TableCell>{fmtDate(it.expectedDeliveryDate)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}
              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => { setViewOrder(null); openEdit(viewOrder); }}>Sửa</Button>
                <Button onClick={() => setViewOrder(null)}>Đóng</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== IMPORT DIALOG ===== */}
      <Dialog open={importDialog} onOpenChange={setImportDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nhập Excel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Button variant="outline" size="sm" onClick={downloadTemplate}>Tải mẫu Excel</Button>
            <div className="space-y-1">
              <Label>Chọn file Excel (.xlsx)</Label>
              <Input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleExcelImportFile} />
            </div>
            {importRows.length > 0 && (
              <p className="text-sm text-muted-foreground">Đọc được {importRows.length} dòng. Nhấn "Nhập" để tiến hành.</p>
            )}
            {importSuccess && <p className="text-sm text-green-600">{importSuccess}</p>}
            {importErrors.length > 0 && (
              <div className="text-sm text-red-500 space-y-1 max-h-32 overflow-y-auto">
                {importErrors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportDialog(false)}>Đóng</Button>
            <Button disabled={!importRows.length || importMutation.isPending} onClick={handleDoImport}>
              {importMutation.isPending ? "Đang nhập..." : "Nhập"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== DELETE CONFIRM ===== */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
            <AlertDialogDescription>Bạn có chắc muốn xoá đơn hàng này?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex gap-2">
      <span className="text-muted-foreground shrink-0">{label}:</span>
      <span className="font-medium break-all">{String(value)}</span>
    </div>
  );
}

export { CustomerOrders };
