import { useState } from "react";
import { useListMachineKpi } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Activity, Target, Zap, Shield, TrendingUp, TrendingDown, Minus } from "lucide-react";

function OEEBar({ value, label }: { value: number; label: string }) {
  const color = value >= 80 ? "bg-green-500" : value >= 65 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{value.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.min(value, 100)}%` }} />
      </div>
    </div>
  );
}

function PlanStatusBadge({ status }: { status: string }) {
  if (status === "ahead") return <Badge className="bg-blue-100 text-blue-700">Vượt KH</Badge>;
  if (status === "on_track") return <Badge className="bg-green-100 text-green-700">Đạt KH</Badge>;
  if (status === "behind") return <Badge className="bg-red-100 text-red-700">Trễ KH</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}

export default function MachineKpi() {
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const { data: kpiList = [], isLoading } = useListMachineKpi(
    { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined },
    { query: { enabled: true } as any }
  );

  const avgOEE = kpiList.length > 0
    ? kpiList.reduce((s, k) => s + k.oeeScore, 0) / kpiList.length
    : 0;
  const totalOK = kpiList.reduce((s, k) => s + k.actualOkQty, 0);
  const totalNG = kpiList.reduce((s, k) => s + k.actualNgQty, 0);
  const behindCount = kpiList.filter((k) => k.planStatus === "behind").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hiệu suất máy & OEE</h1>
        <p className="text-muted-foreground">Chỉ số KPI theo từng máy: OEE, Tính sẵn sàng, Hiệu suất, Chất lượng</p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4 flex-wrap">
            <div className="space-y-1">
              <Label className="text-xs">Từ ngày</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-40" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Đến ngày</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-40" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Activity className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">OEE Trung bình</span>
            </div>
            <p className="text-2xl font-bold">{avgOEE.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground mt-1">
              {avgOEE >= 80 ? "Xuất sắc (≥80%)" : avgOEE >= 65 ? "Tốt (65-80%)" : "Cần cải thiện (<65%)"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-green-500" />
              <span className="text-xs text-muted-foreground">Tổng sản lượng OK</span>
            </div>
            <p className="text-2xl font-bold">{totalOK.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">sản phẩm đạt</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown className="h-4 w-4 text-red-500" />
              <span className="text-xs text-muted-foreground">Tổng NG</span>
            </div>
            <p className="text-2xl font-bold">{totalNG.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">sản phẩm lỗi</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Target className="h-4 w-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">Máy trễ kế hoạch</span>
            </div>
            <p className="text-2xl font-bold">{behindCount}</p>
            <p className="text-xs text-muted-foreground mt-1">trên {kpiList.length} máy</p>
          </CardContent>
        </Card>
      </div>

      {/* OEE Cards per machine */}
      {kpiList.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {kpiList.map((k) => (
            <Card key={k.machineId} className={k.planStatus === "behind" ? "border-red-300" : ""}>
              <CardHeader className="pb-2">
                <div className="flex justify-between items-center">
                  <CardTitle className="text-base">{k.machineName}</CardTitle>
                  <PlanStatusBadge status={k.planStatus} />
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground text-xs">KH</span>
                    <p className="font-semibold">{k.plannedQty.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">Thực OK</span>
                    <p className="font-semibold text-green-600">{k.actualOkQty.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">% Hoàn thành</span>
                    <p className="font-semibold">{(k.planCompletionPct ?? 0).toFixed(1)}%</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-xs">NG</span>
                    <p className="font-semibold text-red-600">{k.actualNgQty.toLocaleString()}</p>
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t">
                  <OEEBar value={k.oeeScore} label="OEE" />
                  <OEEBar value={k.availability} label="Tính sẵn sàng" />
                  <OEEBar value={k.performance} label="Hiệu suất" />
                  <OEEBar value={k.qualityRate} label="Chất lượng" />
                </div>
                {k.planStatus === "behind" && k.delayReason && (
                  <p className="text-xs text-red-600 bg-red-50 p-2 rounded">{k.delayReason}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Detailed Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bảng KPI chi tiết</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Đang tải...</p>
          ) : kpiList.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              Chưa có dữ liệu. Hãy thêm bản ghi năng suất có điền thời gian chạy máy.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Máy</TableHead>
                  <TableHead className="text-right">KH</TableHead>
                  <TableHead className="text-right">OK</TableHead>
                  <TableHead className="text-right">NG</TableHead>
                  <TableHead className="text-right">OEE %</TableHead>
                  <TableHead className="text-right">Sẵn sàng %</TableHead>
                  <TableHead className="text-right">Hiệu suất %</TableHead>
                  <TableHead className="text-right">Chất lượng %</TableHead>
                  <TableHead className="text-right">Hoàn thành %</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {kpiList.map((k) => (
                  <TableRow key={k.machineId} className={k.planStatus === "behind" ? "bg-red-50" : ""}>
                    <TableCell className="font-medium">{k.machineName}</TableCell>
                    <TableCell className="text-right">{k.plannedQty.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-green-600">{k.actualOkQty.toLocaleString()}</TableCell>
                    <TableCell className="text-right text-red-600">{k.actualNgQty.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-bold">
                      <span className={k.oeeScore >= 80 ? "text-green-600" : k.oeeScore >= 65 ? "text-yellow-600" : "text-red-600"}>
                        {k.oeeScore.toFixed(1)}%
                      </span>
                    </TableCell>
                    <TableCell className="text-right">{k.availability.toFixed(1)}%</TableCell>
                    <TableCell className="text-right">{k.performance.toFixed(1)}%</TableCell>
                    <TableCell className="text-right">{k.qualityRate.toFixed(1)}%</TableCell>
                    <TableCell className="text-right">{(k.planCompletionPct ?? 0).toFixed(1)}%</TableCell>
                    <TableCell><PlanStatusBadge status={k.planStatus} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
