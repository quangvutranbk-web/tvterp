import { useState } from "react";
import { useGetProfitLoss } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, DollarSign, ShoppingCart, Package, Cpu } from "lucide-react";

function fmt(n: number) {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(1) + "tr";
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(0) + "k";
  return n.toString();
}
function fmtFull(n: number) { return n.toLocaleString("vi-VN") + " đ"; }

const COLORS = ["#2563eb","#16a34a","#d97706","#dc2626","#7c3aed","#0891b2","#be185d","#65a30d"];

const MONTHS: { label: string; value: string }[] = (() => {
  const arr = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    arr.push({ value: v, label: new Date(d).toLocaleDateString("vi-VN", { month: "long", year: "numeric" }) });
  }
  return arr;
})();

function StatCard({ title, value, sub, icon: Icon, color }: { title: string; value: string; sub?: string; icon: any; color: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
          <Icon className={`h-4 w-4 ${color}`} />{title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

export function ProfitLossPage() {
  const [period, setPeriod] = useState<string>("all");
  const { data, isLoading } = useGetProfitLoss(
    period !== "all" ? { period } : {},
    { query: { enabled: true } as any }
  );

  if (isLoading) return <div className="p-4">Đang tính toán...</div>;

  const summary = data?.summary ?? { totalRevenue: 0, totalCost: 0, totalProfit: 0, profitMargin: 0 };
  const orders = data?.orders ?? [];
  const byProduct = data?.byProduct ?? [];
  const byMachine = data?.byMachine ?? [];
  const monthlyTrend = data?.monthlyTrend ?? [];

  const costBreakdown = orders.length > 0 ? [
    { name: "Nguyên vật liệu", value: orders.reduce((s, r) => s + r.materialCost, 0) },
    { name: "Nhân công", value: orders.reduce((s, r) => s + r.laborCost, 0) },
    { name: "Chi phí máy", value: orders.reduce((s, r) => s + r.machineCost, 0) },
    { name: "Khấu hao", value: orders.reduce((s, r) => s + r.depreciationCost, 0) },
    { name: "Trả góp", value: orders.reduce((s, r) => s + r.financingCost, 0) },
    { name: "Chi phí chung", value: orders.reduce((s, r) => s + r.overheadCost, 0) },
  ].filter((c) => c.value > 0) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Doanh thu & Lãi lỗ (P&L)</h2>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả thời gian</SelectItem>
            {MONTHS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Tổng doanh thu" value={fmt(summary.totalRevenue) + " đ"} sub={fmtFull(summary.totalRevenue)} icon={ShoppingCart} color="text-blue-600" />
        <StatCard title="Tổng chi phí" value={fmt(summary.totalCost) + " đ"} sub={fmtFull(summary.totalCost)} icon={Package} color="text-orange-600" />
        <StatCard title="Lợi nhuận" value={fmt(summary.totalProfit) + " đ"} sub={fmtFull(summary.totalProfit)} icon={summary.totalProfit >= 0 ? TrendingUp : TrendingDown} color={summary.totalProfit >= 0 ? "text-green-600" : "text-red-600"} />
        <StatCard title="Tỷ suất lợi nhuận" value={summary.profitMargin.toFixed(1) + "%"} icon={DollarSign} color={summary.profitMargin >= 0 ? "text-green-600" : "text-red-600"} />
      </div>

      <Tabs defaultValue="trend">
        <TabsList>
          <TabsTrigger value="trend">Xu hướng</TabsTrigger>
          <TabsTrigger value="breakdown">Cấu trúc chi phí</TabsTrigger>
          <TabsTrigger value="byproduct">Theo sản phẩm</TabsTrigger>
          <TabsTrigger value="bymachine">Theo máy</TabsTrigger>
          <TabsTrigger value="orders">Chi tiết đơn SX</TabsTrigger>
        </TabsList>

        <TabsContent value="trend" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Xu hướng Doanh thu – Chi phí – Lợi nhuận theo tháng</CardTitle></CardHeader>
            <CardContent>
              {monthlyTrend.length === 0 ? (
                <p className="text-center text-muted-foreground py-10">Không có dữ liệu</p>
              ) : (
                <ResponsiveContainer width="100%" height={320}>
                  <LineChart data={monthlyTrend} margin={{ left: 20, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={(v) => fmt(v)} />
                    <Tooltip formatter={(v: number) => fmtFull(v)} />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" name="Doanh thu" stroke="#2563eb" strokeWidth={2} dot />
                    <Line type="monotone" dataKey="cost" name="Chi phí" stroke="#d97706" strokeWidth={2} dot />
                    <Line type="monotone" dataKey="profit" name="Lợi nhuận" stroke="#16a34a" strokeWidth={2} dot />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="breakdown" className="mt-4">
          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Cơ cấu chi phí (Tất cả đơn SX)</CardTitle></CardHeader>
              <CardContent>
                {costBreakdown.length === 0 ? (
                  <p className="text-center text-muted-foreground py-10">Không có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie data={costBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {costBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v: number) => fmtFull(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Chi tiết cơ cấu chi phí</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Loại chi phí</TableHead>
                    <TableHead className="text-right">Giá trị (đ)</TableHead>
                    <TableHead className="text-right">Tỷ lệ</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {costBreakdown.map((c, i) => {
                      const totalC = costBreakdown.reduce((s, x) => s + x.value, 0);
                      return (
                        <TableRow key={i}>
                          <TableCell className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                            {c.name}
                          </TableCell>
                          <TableCell className="text-right">{c.value.toLocaleString("vi-VN")}</TableCell>
                          <TableCell className="text-right">{totalC > 0 ? ((c.value / totalC) * 100).toFixed(1) : 0}%</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="byproduct" className="mt-4">
          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Lợi nhuận theo sản phẩm</CardTitle></CardHeader>
              <CardContent>
                {byProduct.length === 0 ? (
                  <p className="text-center text-muted-foreground py-10">Không có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={byProduct.slice(0, 8)} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" tickFormatter={(v) => fmt(v)} />
                      <YAxis type="category" dataKey="productName" width={100} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => fmtFull(v)} />
                      <Legend />
                      <Bar dataKey="revenue" name="Doanh thu" fill="#2563eb" />
                      <Bar dataKey="profit" name="Lợi nhuận" fill={byProduct[0]?.profit >= 0 ? "#16a34a" : "#dc2626"} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Bảng chi tiết sản phẩm</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead className="text-right">Doanh thu</TableHead>
                    <TableHead className="text-right">Chi phí</TableHead>
                    <TableHead className="text-right">Lợi nhuận</TableHead>
                    <TableHead className="text-right">Biên LN</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {byProduct.map((p) => (
                      <TableRow key={p.productId}>
                        <TableCell className="font-medium max-w-28 truncate">{p.productName}</TableCell>
                        <TableCell className="text-right">{fmt(p.revenue)}</TableCell>
                        <TableCell className="text-right">{fmt(p.totalCost)}</TableCell>
                        <TableCell className={`text-right font-semibold ${p.profit >= 0 ? "text-green-600" : "text-red-600"}`}>{fmt(p.profit)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={p.profitMargin >= 0 ? "default" : "destructive"}>{p.profitMargin.toFixed(1)}%</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {byProduct.length === 0 && <TableRow><TableCell colSpan={5} className="text-center py-4 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="bymachine" className="mt-4">
          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Chi phí theo máy</CardTitle></CardHeader>
              <CardContent>
                {byMachine.length === 0 ? (
                  <p className="text-center text-muted-foreground py-10">Không có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={byMachine} margin={{ left: 10, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="machineName" tick={{ fontSize: 11 }} />
                      <YAxis tickFormatter={(v) => fmt(v)} />
                      <Tooltip formatter={(v: number) => fmtFull(v)} />
                      <Legend />
                      <Bar dataKey="totalCost" name="Tổng chi phí" fill="#d97706" />
                      <Bar dataKey="depreciationCost" name="Khấu hao" fill="#7c3aed" />
                      <Bar dataKey="financingCost" name="Trả góp" fill="#dc2626" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Bảng chi tiết theo máy</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHeader><TableRow>
                    <TableHead>Máy</TableHead>
                    <TableHead className="text-right">Tổng CP</TableHead>
                    <TableHead className="text-right">Khấu hao</TableHead>
                    <TableHead className="text-right">Trả góp</TableHead>
                  </TableRow></TableHeader>
                  <TableBody>
                    {byMachine.map((m) => (
                      <TableRow key={m.machineId}>
                        <TableCell className="font-medium"><Cpu className="inline h-3 w-3 mr-1" />{m.machineName}</TableCell>
                        <TableCell className="text-right font-semibold">{fmt(m.totalCost)}</TableCell>
                        <TableCell className="text-right text-purple-600">{fmt(m.depreciationCost)}</TableCell>
                        <TableCell className="text-right text-red-600">{fmt(m.financingCost)}</TableCell>
                      </TableRow>
                    ))}
                    {byMachine.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-4 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="orders" className="mt-4">
          <Card>
            <CardHeader><CardTitle>Chi tiết P&L từng lệnh sản xuất ({orders.length} lệnh)</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Lệnh SX</TableHead>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead>Máy</TableHead>
                      <TableHead className="text-right">OK Qty</TableHead>
                      <TableHead className="text-right">Doanh thu</TableHead>
                      <TableHead className="text-right">NVL</TableHead>
                      <TableHead className="text-right">Nhân công</TableHead>
                      <TableHead className="text-right">Máy</TableHead>
                      <TableHead className="text-right">Khấu hao</TableHead>
                      <TableHead className="text-right">CP Chung</TableHead>
                      <TableHead className="text-right">Tổng CP</TableHead>
                      <TableHead className="text-right">Lợi nhuận</TableHead>
                      <TableHead className="text-right">Biên LN</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders.map((o) => (
                      <TableRow key={o.productionOrderId}>
                        <TableCell className="font-mono text-sm">{o.productionCode}</TableCell>
                        <TableCell className="max-w-28 truncate">{o.productName}</TableCell>
                        <TableCell className="text-sm">{o.machineName ?? "—"}</TableCell>
                        <TableCell className="text-right">{o.okQty.toLocaleString()}</TableCell>
                        <TableCell className="text-right text-blue-600">{fmt(o.revenue)}</TableCell>
                        <TableCell className="text-right">{fmt(o.materialCost)}</TableCell>
                        <TableCell className="text-right">{fmt(o.laborCost)}</TableCell>
                        <TableCell className="text-right">{fmt(o.machineCost)}</TableCell>
                        <TableCell className="text-right text-purple-600">{fmt(o.depreciationCost)}</TableCell>
                        <TableCell className="text-right">{fmt(o.overheadCost)}</TableCell>
                        <TableCell className="text-right font-semibold">{fmt(o.totalCost)}</TableCell>
                        <TableCell className={`text-right font-bold ${o.profit >= 0 ? "text-green-600" : "text-red-600"}`}>{fmt(o.profit)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant={o.profitMargin >= 0 ? "default" : "destructive"}>{o.profitMargin.toFixed(1)}%</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {orders.length === 0 && (
                      <TableRow><TableCell colSpan={13} className="text-center py-6 text-muted-foreground">Không có dữ liệu lệnh sản xuất</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
