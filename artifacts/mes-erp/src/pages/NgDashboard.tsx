import { useState } from "react";
import { useGetNgDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { TrendingDown, AlertTriangle, Package, Settings2 } from "lucide-react";

const PIE_COLORS = ["#ef4444", "#f97316", "#eab308", "#22c55e", "#3b82f6", "#8b5cf6", "#ec4899", "#14b8a6", "#f59e0b", "#6366f1"];

const NG_TYPE_LABELS: Record<string, string> = {
  flash: "Bavia", sink_mark: "Lõm bề mặt", short_shot: "Thiếu nhựa",
  warping: "Cong vênh", color_deviation: "Lệch màu", dimension_deviation: "Lệch KT",
  weight_deviation: "Lệch TL", bubble: "Bọt khí", contamination: "Tạp chất", other: "Khác",
};

export default function NgDashboard() {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10);
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().slice(0, 10));

  const { data: dashboard, isLoading } = useGetNgDashboard(
    { dateFrom, dateTo },
    { query: { enabled: true } as any }
  );

  // byNgType is { type, qty }[] from API
  const byTypePie = ((dashboard?.byNgType ?? []) as any[]).map((item) => ({
    name: NG_TYPE_LABELS[item.type] ?? item.type, value: Number(item.qty ?? 0),
  }));

  // byMachine is { machineId, machineName, qty }[]
  const byMachineBar = ((dashboard?.byMachine ?? []) as any[]).map((item) => ({
    name: item.machineName ?? `M#${item.machineId}`, NG: Number(item.qty ?? 0),
  }));

  // byProduct is { productId, productName, qty }[]
  const byProductBar = ((dashboard?.byProduct ?? []) as any[]).map((item) => ({
    name: item.productName ?? `SP#${item.productId}`, NG: Number(item.qty ?? 0),
  }));

  // trend is { date, qty }[]
  const trend = ((dashboard?.trend ?? []) as any[]).map((t) => ({
    date: t.date, NG: Number(t.qty ?? 0),
  }));

  const topType = [...byTypePie].sort((a, b) => b.value - a.value)[0];
  const topMachine = [...byMachineBar].sort((a, b) => b.NG - a.NG)[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard giảm NG</h1>
        <p className="text-muted-foreground">Phân tích xu hướng NG để xác định ưu tiên cải tiến</p>
      </div>

      {/* Date filter */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4 flex-wrap">
            <div className="space-y-1"><Label className="text-xs">Từ ngày</Label><Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" /></div>
            <div className="space-y-1"><Label className="text-xs">Đến ngày</Label><Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" /></div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-center text-muted-foreground py-16">Đang tải dữ liệu...</p>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card><CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1"><AlertTriangle className="h-4 w-4 text-red-500" /><span className="text-xs text-muted-foreground">Tổng NG</span></div>
              <p className="text-2xl font-bold text-red-600">{(dashboard?.totalNgQty ?? 0).toLocaleString()}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1"><TrendingDown className="h-4 w-4 text-orange-500" /><span className="text-xs text-muted-foreground">Loại NG nhiều nhất</span></div>
              <p className="text-base font-bold">{topType ? `${topType.name} (${topType.value})` : "—"}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1"><Settings2 className="h-4 w-4 text-blue-500" /><span className="text-xs text-muted-foreground">Máy NG nhiều nhất</span></div>
              <p className="text-base font-bold">{topMachine ? `${topMachine.name} (${topMachine.NG})` : "—"}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1"><Package className="h-4 w-4 text-purple-500" /><span className="text-xs text-muted-foreground">Vấn đề còn mở</span></div>
              <p className="text-2xl font-bold">{dashboard?.openIssues ?? 0}</p>
            </CardContent></Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* By Type Pie */}
            <Card>
              <CardHeader><CardTitle className="text-base">Phân bố loại NG</CardTitle></CardHeader>
              <CardContent>
                {byTypePie.length === 0 ? (
                  <p className="text-center text-muted-foreground py-12">Chưa có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <PieChart>
                      <Pie data={byTypePie} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                        {byTypePie.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* By Machine Bar */}
            <Card>
              <CardHeader><CardTitle className="text-base">NG theo máy</CardTitle></CardHeader>
              <CardContent>
                {byMachineBar.length === 0 ? (
                  <p className="text-center text-muted-foreground py-12">Chưa có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={byMachineBar} margin={{ top: 5, right: 10, left: 0, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="NG" fill="#ef4444" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* By Product Bar */}
            <Card>
              <CardHeader><CardTitle className="text-base">NG theo sản phẩm</CardTitle></CardHeader>
              <CardContent>
                {byProductBar.length === 0 ? (
                  <p className="text-center text-muted-foreground py-12">Chưa có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={byProductBar} margin={{ top: 5, right: 10, left: 0, bottom: 40 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-30} textAnchor="end" />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="NG" fill="#f97316" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Trend Line */}
            <Card>
              <CardHeader><CardTitle className="text-base">Xu hướng NG theo ngày</CardTitle></CardHeader>
              <CardContent>
                {trend.length === 0 ? (
                  <p className="text-center text-muted-foreground py-12">Chưa có dữ liệu</p>
                ) : (
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={trend} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="NG" stroke="#ef4444" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
