import { useState } from "react";
import {
  useListCustomerOrders,
  useListCustomers,
  useListProducts,
  useCreateCustomerOrder,
  useDeleteCustomerOrder,
  getListCustomerOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Trash2, X, Download } from "lucide-react";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "Chờ xử lý", variant: "secondary" },
  in_progress: { label: "Đang sản xuất", variant: "default" },
  completed: { label: "Hoàn thành", variant: "outline" },
  cancelled: { label: "Đã hủy", variant: "destructive" },
};

const PRIORITY_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  high: { label: "Cao", variant: "destructive" },
  normal: { label: "Thường", variant: "secondary" },
  low: { label: "Thấp", variant: "outline" },
};

export function CustomerOrders() {
  const qc = useQueryClient();
  const [orderTypeTab, setOrderTypeTab] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const params = statusFilter !== "all" ? { status: statusFilter as any } : undefined;
  const { data: allOrders, isLoading } = useListCustomerOrders(params);
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();
  const createMut = useCreateCustomerOrder();
  const deleteMut = useDeleteCustomerOrder();

  const orders = allOrders?.filter((o) => {
    if (orderTypeTab === "confirmed") return (o as any).orderType === "confirmed";
    if (orderTypeTab === "forecast") return (o as any).orderType === "forecast";
    return true;
  });

  const [open, setOpen] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const [customerId, setCustomerId] = useState<string>("");
  const [orderDate, setOrderDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [dueDate, setDueDate] = useState(format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");
  const [orderType, setOrderType] = useState<string>("confirmed");
  const [forecastMonth, setForecastMonth] = useState("");
  const [priority, setPriority] = useState<string>("normal");
  const [items, setItems] = useState<{ productId: string; quantity: string; unitPrice: string }[]>([
    { productId: "", quantity: "", unitPrice: "" },
  ]);

  const reset = () => {
    setPoNumber("");
    setCustomerId("");
    setOrderDate(format(new Date(), "yyyy-MM-dd"));
    setDueDate(format(new Date(Date.now() + 7 * 86400000), "yyyy-MM-dd"));
    setNotes("");
    setOrderType("confirmed");
    setForecastMonth("");
    setPriority("normal");
    setItems([{ productId: "", quantity: "", unitPrice: "" }]);
  };

  const handleSubmit = async () => {
    if (!poNumber || !customerId || items.some((it) => !it.productId || !it.quantity || !it.unitPrice)) return;
    await createMut.mutateAsync({
      data: {
        poNumber,
        customerId: Number(customerId),
        orderDate,
        dueDate,
        status: "pending",
        orderType,
        forecastMonth: orderType === "forecast" && forecastMonth ? forecastMonth : null,
        priority,
        notes: notes || null,
        items: items.map((it) => ({
          productId: Number(it.productId),
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
        })),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListCustomerOrdersQueryKey() });
    reset();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa đơn hàng này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListCustomerOrdersQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  const confirmedCount = allOrders?.filter((o) => (o as any).orderType === "confirmed").length ?? 0;
  const forecastCount = allOrders?.filter((o) => (o as any).orderType === "forecast").length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Đơn hàng khách hàng</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { window.location.href = `${BASE}/api/customer-orders/export`; }}>
            <Download className="mr-2 h-4 w-4" /> Xuất Excel
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả trạng thái</SelectItem>
              <SelectItem value="pending">Chờ xử lý</SelectItem>
              <SelectItem value="in_progress">Đang sản xuất</SelectItem>
              <SelectItem value="completed">Hoàn thành</SelectItem>
              <SelectItem value="cancelled">Đã hủy</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Thêm đơn hàng</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>Đơn hàng mới</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-2">
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Mã PO</Label><Input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="PO-2026-XXXX" /></div>
                  <div><Label>Khách hàng</Label>
                    <Select value={customerId} onValueChange={setCustomerId}>
                      <SelectTrigger><SelectValue placeholder="Chọn khách hàng" /></SelectTrigger>
                      <SelectContent>{customers?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Ngày đặt</Label><Input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)} /></div>
                  <div><Label>Hạn giao</Label><Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></div>
                  <div>
                    <Label>Loại đơn</Label>
                    <Select value={orderType} onValueChange={setOrderType}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="confirmed">Đã chốt</SelectItem>
                        <SelectItem value="forecast">Dự báo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Ưu tiên</Label>
                    <Select value={priority} onValueChange={setPriority}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">Cao</SelectItem>
                        <SelectItem value="normal">Thường</SelectItem>
                        <SelectItem value="low">Thấp</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {orderType === "forecast" && (
                    <div className="col-span-2">
                      <Label>Tháng dự báo (YYYY-MM)</Label>
                      <Input value={forecastMonth} onChange={(e) => setForecastMonth(e.target.value)} placeholder="2026-05" />
                    </div>
                  )}
                </div>
                <div>
                  <Label>Mặt hàng</Label>
                  <div className="space-y-2 mt-2">
                    {items.map((it, i) => (
                      <div key={i} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-2">
                        <Select value={it.productId} onValueChange={(v) => setItems((arr) => arr.map((x, j) => j === i ? { ...x, productId: v } : x))}>
                          <SelectTrigger><SelectValue placeholder="Sản phẩm" /></SelectTrigger>
                          <SelectContent>{products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
                        </Select>
                        <Input type="number" placeholder="SL" value={it.quantity} onChange={(e) => setItems((arr) => arr.map((x, j) => j === i ? { ...x, quantity: e.target.value } : x))} />
                        <Input type="number" placeholder="Đơn giá" value={it.unitPrice} onChange={(e) => setItems((arr) => arr.map((x, j) => j === i ? { ...x, unitPrice: e.target.value } : x))} />
                        <Button type="button" variant="ghost" size="icon" onClick={() => setItems((arr) => arr.filter((_, j) => j !== i))}><X className="h-4 w-4" /></Button>
                      </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={() => setItems((arr) => [...arr, { productId: "", quantity: "", unitPrice: "" }])}><Plus className="mr-2 h-4 w-4" /> Thêm mặt hàng</Button>
                  </div>
                </div>
                <div><Label>Ghi chú</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => { reset(); setOpen(false); }}>Hủy</Button>
                <Button onClick={handleSubmit} disabled={createMut.isPending}>Lưu</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="flex gap-4">
        <Card className="flex-1 text-center py-3">
          <div className="text-2xl font-bold text-blue-600">{confirmedCount}</div>
          <div className="text-sm text-muted-foreground">Đã chốt</div>
        </Card>
        <Card className="flex-1 text-center py-3">
          <div className="text-2xl font-bold text-yellow-600">{forecastCount}</div>
          <div className="text-sm text-muted-foreground">Dự báo</div>
        </Card>
        <Card className="flex-1 text-center py-3">
          <div className="text-2xl font-bold">{(allOrders?.length ?? 0)}</div>
          <div className="text-sm text-muted-foreground">Tổng đơn</div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách đơn hàng</CardTitle>
          <Tabs value={orderTypeTab} onValueChange={setOrderTypeTab}>
            <TabsList>
              <TabsTrigger value="all">Tất cả</TabsTrigger>
              <TabsTrigger value="confirmed">Đã chốt</TabsTrigger>
              <TabsTrigger value="forecast">Dự báo</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã PO</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Ưu tiên</TableHead>
                <TableHead>Ngày đặt</TableHead>
                <TableHead>Hạn giao</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Tổng tiền</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders?.map((o) => {
                const s = STATUS_LABELS[o.status] ?? { label: o.status, variant: "secondary" as const };
                const p = PRIORITY_LABELS[(o as any).priority ?? "normal"] ?? PRIORITY_LABELS.normal;
                return (
                  <TableRow key={o.id}>
                    <TableCell className="font-mono">
                      {o.poNumber}
                      {(o as any).forecastMonth && <div className="text-xs text-muted-foreground">Tháng: {(o as any).forecastMonth}</div>}
                    </TableCell>
                    <TableCell className="font-medium">{o.customerName}</TableCell>
                    <TableCell>
                      <Badge variant={(o as any).orderType === "forecast" ? "outline" : "default"}>
                        {(o as any).orderType === "forecast" ? "Dự báo" : "Đã chốt"}
                      </Badge>
                    </TableCell>
                    <TableCell><Badge variant={p.variant}>{p.label}</Badge></TableCell>
                    <TableCell>{format(new Date(o.orderDate), "dd/MM/yyyy")}</TableCell>
                    <TableCell>{format(new Date(o.dueDate), "dd/MM/yyyy")}</TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-right font-mono">{Number(o.totalAmount).toLocaleString("vi-VN")} ₫</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(o.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!orders || orders.length === 0) && (
                <TableRow><TableCell colSpan={9} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
