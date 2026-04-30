import React from "react";
import { 
  useGetDashboardSummary, 
  useGetProductionByMachine, 
  useGetRecentActivity,
  useGetMrp,
  useListCustomerOrders,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Users, ShoppingCart, PlayCircle, CheckCircle2, XCircle, Cpu, Clock, Truck, CreditCard, DollarSign, Activity, AlertTriangle
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

function StatCard({ 
  title, value, icon: Icon, description, trend, colorClass 
}: { 
  title: string, value: string | number, icon: any, description?: string, trend?: string, colorClass: string 
}) {
  return (
    <Card className="hover-elevate transition-shadow overflow-hidden group">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
            <h3 className="text-2xl font-bold tracking-tight text-foreground">{value}</h3>
            {description && (
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                {trend && <span className={cn("font-medium", trend.startsWith('+') ? "text-chart-1" : "text-destructive")}>{trend}</span>}
                {description}
              </p>
            )}
          </div>
          <div className={cn("h-12 w-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110", colorClass)}>
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: prodByMachine, isLoading: isLoadingProd } = useGetProductionByMachine();
  const { data: activities, isLoading: isLoadingActivity } = useGetRecentActivity();
  const { data: mrpRows } = useGetMrp();
  const { data: customerOrders } = useListCustomerOrders();

  const shortageItems = (mrpRows ?? []).filter((r) => r.status === "shortage");
  const confirmedOrders = (customerOrders ?? []).filter((o) => (o as any).orderType === "confirmed" || !(o as any).orderType);
  const forecastOrders = (customerOrders ?? []).filter((o) => (o as any).orderType === "forecast");

  if (isLoadingSummary || isLoadingProd || isLoadingActivity) {
    return (
      <div className="grid gap-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="h-32 animate-pulse bg-muted/20" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Đang chạy" 
          value={summary?.runningMachines || 0} 
          icon={PlayCircle} 
          description={`/ ${((summary?.runningMachines || 0) + (summary?.stoppedMachines || 0))} máy ép`}
          colorClass="bg-primary/10 text-primary"
        />
        <StatCard 
          title="OK Hôm nay" 
          value={summary?.finishedToday || 0} 
          icon={CheckCircle2} 
          colorClass="bg-chart-1/10 text-chart-1"
        />
        <StatCard 
          title="NG Hôm nay" 
          value={summary?.ngToday || 0} 
          icon={XCircle} 
          colorClass="bg-destructive/10 text-destructive"
        />
        <StatCard 
          title="Đơn hàng mở" 
          value={summary?.openCustomerOrders || 0} 
          icon={ShoppingCart} 
          description={`${confirmedOrders.length} chốt · ${forecastOrders.length} dự báo`}
          colorClass="bg-chart-4/10 text-chart-4"
        />
        <StatCard 
          title="Doanh thu tháng" 
          value={formatCurrency(summary?.revenueThisMonth || 0)} 
          icon={DollarSign} 
          colorClass="bg-primary/10 text-primary"
        />
        <StatCard 
          title="Công nợ phải thu" 
          value={formatCurrency(summary?.outstandingReceivables || 0)} 
          icon={CreditCard} 
          colorClass="bg-destructive/10 text-destructive"
        />
        <StatCard 
          title="Giao hàng chờ" 
          value={summary?.pendingDeliveries || 0} 
          icon={Truck} 
          colorClass="bg-chart-5/10 text-chart-5"
        />
        <StatCard 
          title="Khách hàng" 
          value={summary?.totalCustomers || 0} 
          icon={Users} 
          colorClass="bg-muted text-muted-foreground"
        />
      </div>

      {shortageItems.length > 0 && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/10">
          <CardHeader className="pb-3">
            <CardTitle className="text-red-700 text-base flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Cảnh báo thiếu nguyên liệu ({shortageItems.length} dòng)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Map(shortageItems.map((r) => [r.materialCode, r])).values()).slice(0, 8).map((r) => (
                <span key={r.materialCode} className="inline-flex items-center gap-1 bg-red-100 dark:bg-red-900/30 text-red-700 text-xs px-2 py-1 rounded-full">
                  <AlertTriangle className="h-3 w-3" />
                  {r.materialCode} — thiếu {r.shortage.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}
                </span>
              ))}
              {shortageItems.length > 8 && <span className="text-xs text-red-500 self-center">+{shortageItems.length - 8} khác</span>}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg font-semibold">Sản lượng theo máy</CardTitle>
            <CardDescription>Số lượng OK và NG trong ca hiện tại</CardDescription>
          </CardHeader>
          <CardContent className="p-6 flex-1 min-h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={prodByMachine || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="machineCode" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                  dy={10}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} 
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', color: 'hsl(var(--foreground))' }}
                />
                <Legend wrapperStyle={{ paddingTop: '20px' }} />
                <Bar dataKey="okCount" name="OK" fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} maxBarSize={50} />
                <Bar dataKey="ngCount" name="NG" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} maxBarSize={50} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="flex flex-col">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Hoạt động gần đây
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto max-h-[400px] scrollbar-thin">
            <div className="divide-y divide-border/50">
              {activities?.map((activity) => (
                <div key={activity.id} className="p-4 hover:bg-muted/30 transition-colors flex gap-4">
                  <div className="mt-0.5">
                    {activity.kind === 'order' && <ShoppingCart className="h-4 w-4 text-chart-4" />}
                    {activity.kind === 'production' && <PlayCircle className="h-4 w-4 text-primary" />}
                    {activity.kind === 'machine' && <Cpu className="h-4 w-4 text-muted-foreground" />}
                    {activity.kind === 'delivery' && <Truck className="h-4 w-4 text-chart-5" />}
                    {!['order', 'production', 'machine', 'delivery'].includes(activity.kind) && <Activity className="h-4 w-4 text-muted-foreground" />}
                  </div>
                  <div>
                    <p className="text-sm text-foreground leading-snug">{activity.message}</p>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {format(new Date(activity.timestamp), 'HH:mm dd/MM/yyyy')}
                    </p>
                  </div>
                </div>
              ))}
              {(!activities || activities.length === 0) && (
                <div className="p-8 text-center text-muted-foreground text-sm">
                  Không có hoạt động nào gần đây
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}