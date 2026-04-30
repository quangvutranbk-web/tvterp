import { useState } from "react";
import {
  useListDeliveries,
  useListCustomers,
  useListProducts,
  useCreateDelivery,
  useUpdateDelivery,
  useDeleteDelivery,
  getListDeliveriesQueryKey,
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
import { Plus, Trash2, Truck, Download } from "lucide-react";
import { format } from "date-fns";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

const STATUS: Record<string, { label: string; variant: "default" | "secondary" | "outline" | "destructive" }> = {
  pending: { label: "Chờ giao", variant: "secondary" },
  in_transit: { label: "Đang giao", variant: "default" },
  delivered: { label: "Đã giao", variant: "outline" },
  cancelled: { label: "Hủy", variant: "destructive" },
};

export function Deliveries() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const params = statusFilter !== "all" ? { status: statusFilter as any } : undefined;
  const { data: deliveries, isLoading } = useListDeliveries(params);
  const { data: customers } = useListCustomers();
  const { data: products } = useListProducts();
  const createMut = useCreateDelivery();
  const updateMut = useUpdateDelivery();
  const deleteMut = useDeleteDelivery();

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [carrier, setCarrier] = useState("");
  const [trackingCode, setTrackingCode] = useState("");

  const reset = () => { setCode(""); setCustomerId(""); setProductId(""); setQuantity(""); setCarrier(""); setTrackingCode(""); };

  const handleCreate = async () => {
    if (!code || !customerId || !productId || !quantity) return;
    await createMut.mutateAsync({
      data: {
        code, customerId: Number(customerId), productId: Number(productId),
        quantity: Number(quantity), deliveryDate, status: "pending",
        carrier: carrier || null, trackingCode: trackingCode || null,
        notes: null, customerOrderId: null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListDeliveriesQueryKey() });
    reset(); setOpen(false);
  };

  const setStatus = async (d: any, status: string) => {
    await updateMut.mutateAsync({
      id: d.id,
      data: {
        ...d, status,
        deliveryDate: typeof d.deliveryDate === "string" ? d.deliveryDate : new Date(d.deliveryDate).toISOString(),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListDeliveriesQueryKey() });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa phiếu giao này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListDeliveriesQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Giao hàng</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={() => { window.location.href = `${BASE}/api/deliveries/export`; }}>
            <Download className="mr-2 h-4 w-4" /> Xuất Excel
          </Button>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả</SelectItem>
              <SelectItem value="pending">Chờ giao</SelectItem>
              <SelectItem value="in_transit">Đang giao</SelectItem>
              <SelectItem value="delivered">Đã giao</SelectItem>
              <SelectItem value="cancelled">Hủy</SelectItem>
            </SelectContent>
          </Select>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Tạo phiếu giao</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Phiếu giao mới</DialogTitle></DialogHeader>
              <div className="grid gap-4 py-2">
                <div><Label>Mã phiếu</Label><Input value={code} onChange={(e) => setCode(e.target.value)} placeholder="GH-2026-XXXX" /></div>
                <div><Label>Khách hàng</Label>
                  <Select value={customerId} onValueChange={setCustomerId}>
                    <SelectTrigger><SelectValue placeholder="Chọn KH" /></SelectTrigger>
                    <SelectContent>{customers?.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div><Label>Sản phẩm</Label>
                  <Select value={productId} onValueChange={setProductId}>
                    <SelectTrigger><SelectValue placeholder="Chọn SP" /></SelectTrigger>
                    <SelectContent>{products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><Label>Số lượng</Label><Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></div>
                  <div><Label>Ngày giao</Label><Input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} /></div>
                  <div><Label>Đơn vị vận chuyển</Label><Input value={carrier} onChange={(e) => setCarrier(e.target.value)} /></div>
                  <div><Label>Mã vận đơn</Label><Input value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} /></div>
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

      <Card>
        <CardHeader><CardTitle>Danh sách phiếu giao</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã phiếu</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead className="text-right">SL</TableHead>
                <TableHead>Ngày giao</TableHead>
                <TableHead>Vận chuyển</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries?.map((d: any) => {
                const s = STATUS[d.status] ?? { label: d.status, variant: "secondary" as const };
                return (
                  <TableRow key={d.id}>
                    <TableCell className="font-mono">{d.code}</TableCell>
                    <TableCell>{d.customerName}</TableCell>
                    <TableCell>{d.productSku} — {d.productName}</TableCell>
                    <TableCell className="text-right">{d.quantity}</TableCell>
                    <TableCell>{format(new Date(d.deliveryDate), "dd/MM/yyyy")}</TableCell>
                    <TableCell className="text-xs">{d.carrier ?? "-"}<br /><span className="font-mono text-muted-foreground">{d.trackingCode ?? ""}</span></TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-right">
                      {d.status === "pending" && <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setStatus(d, "in_transit")}><Truck className="h-4 w-4" /></Button>}
                      {d.status === "in_transit" && <Button variant="outline" size="sm" onClick={() => setStatus(d, "delivered")}>Đã giao</Button>}
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(d.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!deliveries || deliveries.length === 0) && (
                <TableRow><TableCell colSpan={8} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
