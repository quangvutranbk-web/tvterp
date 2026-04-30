import { useListProductionOrders, useListCustomerOrders, useListDeliveries, useListReceivables, useListMaterials, useListQualityInspections } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { TrendingUp, Package, Truck, CreditCard, AlertTriangle, CheckCircle2 } from "lucide-react";

const COLORS = ["#2563eb", "#16a34a", "#dc2626", "#ea580c", "#7c3aed"];

export function Reports() {
  const { data: prodOrders } = useListProductionOrders();
  const { data: custOrders } = useListCustomerOrders();
  const { data: deliveries } = useListDeliveries();
  const { data: receivables } = useListReceivables();
  const { data: materials } = useListMaterials();
  const { data: qcInspections } = useListQualityInspections();

  const productionByStatus = [
    { name: "Đã lên KH", value: prodOrders?.filter((o) => o.status === "planned").length ?? 0 },
    { name: "Đang chạy", value: prodOrders?.filter((o) => o.status === "running").length ?? 0 },
    { name: "Hoàn thành", value: prodOrders?.filter((o) => o.status === "completed").length ?? 0 },
    { name: "Đã hủy", value: prodOrders?.filter((o) => o.status === "cancelled").length ?? 0 },
  ].filter((d) => d.value > 0);

  const orderStatusData = [
    { name: "Nháp", value: custOrders?.filter((o) => o.status === "draft").length ?? 0 },
    { name: "Xác nhận", value: custOrders?.filter((o) => o.status === "confirmed").length ?? 0 },
    { name: "Đang SX", value: custOrders?.filter((o) => o.status === "in_production").length ?? 0 },
    { name: "Giao hàng", value: custOrders?.filter((o) => o.status === "delivered").length ?? 0 },
  ].filter((d) => d.value > 0);

  const totalRevenue = receivables?.reduce((a, r) => a + r.amount, 0) ?? 0;
  const totalPaid = receivables?.reduce((a, r) => a + r.paidAmount, 0) ?? 0;
  const totalOverdue = receivables?.filter((r) => r.status === "overdue").reduce((a, r) => a + (r.amount - r.paidAmount), 0) ?? 0;
  const lowStockMaterials = materials?.filter((m) => m.stockQty <= m.reorderLevel) ?? [];
  const totalQCInspected = qcInspections?.reduce((a, i) => a + i.inspectedQty, 0) ?? 0;
  const totalQCPassed = qcInspections?.reduce((a, i) => a + i.passedQty, 0) ?? 0;
  const qcRate = totalQCInspected > 0 ? Math.round(totalQCPassed / totalQCInspected * 100) : 100;

  const machinePerf = prodOrders
    ?.filter((o) => o.machineCode)
    .reduce((acc, o) => {
      const key = o.machineCode!;
      if (!acc[key]) acc[key] = { name: key, okQty: 0, ngQty: 0 };
      acc[key].okQty += o.okQty;
      acc[key].ngQty += o.ngQty;
      return acc;
    }, {} as Record<string, { name: string; okQty: number; ngQty: number }>);
  const machineData = Object.values(machinePerf ?? {});

  const deliveryStatusData = [
    { name: "Chờ giao", value: deliveries?.filter((d) => d.status === "pending").length ?? 0 },
    { name: "Đang giao", value: deliveries?.filter((d) => d.status === "in_transit").length ?? 0 },
    { name: "Đã giao", value: deliveries?.filter((d) => d.status === "delivered").length ?? 0 },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Báo Cáo & Thống Kê</h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <TrendingUp className="h-7 w-7 text-primary" />
            <div>
              <div className="text-lg font-bold">{totalRevenue.toLocaleString("vi-VN")} ₫</div>
              <div className="text-xs text-muted-foreground">Tổng doanh thu</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CreditCard className="h-7 w-7 text-emerald-500" />
            <div>
              <div className="text-lg font-bold text-emerald-600">{totalPaid.toLocaleString("vi-VN")} ₫</div>
              <div className="text-xs text-muted-foreground">Đã thu</div>
            </div>
          </CardContent>
        </Card>
        <Card className={totalOverdue > 0 ? "border-destructive/50" : ""}>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className={`h-7 w-7 ${totalOverdue > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            <div>
              <div className={`text-lg font-bold ${totalOverdue > 0 ? "text-destructive" : ""}`}>{totalOverdue.toLocaleString("vi-VN")} ₫</div>
              <div className="text-xs text-muted-foreground">Quá hạn</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-blue-500" />
            <div>
              <div className="text-lg font-bold text-blue-600">{qcRate}%</div>
              <div className="text-xs text-muted-foreground">Tỉ lệ đạt QC</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-sm">Sản lượng OK/NG theo máy</CardTitle></CardHeader>
          <CardContent>
            {machineData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={machineData}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="okQty" name="OK" fill="#16a34a" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="ngQty" name="NG" fill="#dc2626" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="flex items-center justify-center h-[220px] text-muted-foreground text-sm">Chưa có dữ liệu</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Trạng thái lệnh sản xuất</CardTitle></CardHeader>
          <CardContent>
            {productionByStatus.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={productionByStatus} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {productionByStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : <div className="flex items-center justify-center h-[220px] text-muted-foreground text-sm">Chưa có dữ liệu</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Trạng thái đơn hàng khách hàng</CardTitle></CardHeader>
          <CardContent>
            {orderStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={orderStatusData} layout="vertical">
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={70} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563eb" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : <div className="flex items-center justify-center h-[220px] text-muted-foreground text-sm">Chưa có dữ liệu</div>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Nguyên liệu sắp hết tồn kho</CardTitle></CardHeader>
          <CardContent>
            {lowStockMaterials.length > 0 ? (
              <div className="space-y-2">
                {lowStockMaterials.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-1.5 border-b last:border-0">
                    <div>
                      <span className="font-mono text-xs text-muted-foreground">{m.code}</span>
                      <div className="text-sm font-medium">{m.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-bold text-destructive">{m.stockQty} {m.unit}</div>
                      <div className="text-xs text-muted-foreground">mức an toàn: {m.reorderLevel}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[160px] gap-2 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm font-medium">Tồn kho đủ cho tất cả nguyên liệu</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Tóm tắt giao hàng</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-6">
            {deliveryStatusData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: COLORS[i] }} />
                <span className="text-sm font-medium">{d.name}: <span className="font-bold">{d.value}</span></span>
              </div>
            ))}
            {deliveryStatusData.length === 0 && <span className="text-sm text-muted-foreground">Chưa có dữ liệu giao hàng</span>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
