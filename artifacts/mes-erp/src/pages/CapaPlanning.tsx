import { useState } from "react";
import { useCalculateCapa, useListCustomers, useListMachines, useListCycleTimeMasters } from "@workspace/api-client-react";
import type { CapaResult } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";

const MACHINE_TONS = [160, 260, 450];

function statusColor(status: string) {
  if (status === "red") return "bg-red-100 border-red-300 text-red-700";
  if (status === "yellow") return "bg-yellow-50 border-yellow-300 text-yellow-700";
  return "bg-green-50 border-green-200 text-green-700";
}

function utilBar(pct: number) {
  const clamped = Math.min(pct, 120);
  const color = pct > 100 ? "bg-red-500" : pct > 85 ? "bg-yellow-400" : "bg-green-500";
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 bg-gray-200 rounded h-2.5 overflow-hidden">
        <div className={`h-2.5 rounded ${color}`} style={{ width: `${(clamped / 120) * 100}%` }} />
      </div>
      <span className={`text-sm font-bold min-w-[50px] text-right ${pct > 100 ? "text-red-600" : pct > 85 ? "text-yellow-700" : "text-green-700"}`}>
        {pct.toFixed(1)}%
      </span>
    </div>
  );
}

const nowMonth = new Date().toISOString().slice(0, 7);

export function CapaPlanning() {
  const [params, setParams] = useState({
    month: nowMonth,
    workingDays: 26,
    shiftsPerDay: 2,
    hoursPerShift: 8,
    downtimePercent: 10,
    setupHoursPerOrder: 0.5,
    includeForecasts: false,
    customerId: null as number | null,
    machineTon: null as number | null,
  });

  const [results, setResults] = useState<CapaResult[]>([]);
  const [expandedTon, setExpandedTon] = useState<number | null>(null);
  const [hasCalculated, setHasCalculated] = useState(false);

  const capaMutation = useCalculateCapa();
  const { data: customers = [] } = useListCustomers({});
  const { data: ctList = [] } = useListCycleTimeMasters({});

  function setP<K extends keyof typeof params>(k: K, v: typeof params[K]) {
    setParams((p) => ({ ...p, [k]: v }));
  }

  async function handleCalculate() {
    const payload = {
      month: params.month,
      workingDays: params.workingDays,
      shiftsPerDay: params.shiftsPerDay,
      hoursPerShift: params.hoursPerShift,
      downtimePercent: params.downtimePercent,
      setupHoursPerOrder: params.setupHoursPerOrder,
      includeForecasts: params.includeForecasts,
      customerId: params.customerId ?? undefined,
      machineTon: params.machineTon ?? undefined,
    };
    const data = await capaMutation.mutateAsync({ data: payload });
    setResults(data);
    setHasCalculated(true);
    setExpandedTon(null);
  }

  const effectiveCTCount = ctList.filter((ct) => ct.status === "effective").length;

  // Summary stats
  const overloadedCount = results.filter((r) => r.status === "red").length;
  const warningCount = results.filter((r) => r.status === "yellow").length;
  const avgUtil = results.length > 0
    ? results.reduce((s, r) => s + r.utilizationPct, 0) / results.length
    : 0;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Tính CAPA máy</h1>
        <Badge variant={effectiveCTCount > 0 ? "default" : "destructive"}>
          {effectiveCTCount} CT đang hiệu lực
        </Badge>
      </div>

      {effectiveCTCount === 0 && (
        <div className="border border-orange-200 bg-orange-50 rounded-md p-3 text-sm text-orange-700">
          Chưa có Cycle Time hiệu lực. Hãy vào <strong>Quản lý CT</strong> để duyệt CT trước khi tính CAPA.
        </div>
      )}

      {/* Parameters panel */}
      <Card>
        <CardHeader className="pb-2 pt-4">
          <CardTitle className="text-base">Tham số tính toán</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-4 gap-4">
            <div className="space-y-1">
              <Label>Tháng</Label>
              <Input type="month" value={params.month} onChange={(e) => setP("month", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Ngày làm việc</Label>
              <Input type="number" min={1} max={31} value={params.workingDays} onChange={(e) => setP("workingDays", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Ca/ngày</Label>
              <Input type="number" min={1} max={3} value={params.shiftsPerDay} onChange={(e) => setP("shiftsPerDay", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Giờ/ca</Label>
              <Input type="number" min={1} max={12} step={0.5} value={params.hoursPerShift} onChange={(e) => setP("hoursPerShift", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Downtime kế hoạch (%)</Label>
              <Input type="number" min={0} max={50} step={0.5} value={params.downtimePercent} onChange={(e) => setP("downtimePercent", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Setup/đổi khuôn (giờ/đơn)</Label>
              <Input type="number" min={0} step={0.1} value={params.setupHoursPerOrder} onChange={(e) => setP("setupHoursPerOrder", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Khách hàng</Label>
              <Select value={params.customerId ? String(params.customerId) : "__all__"} onValueChange={(v) => setP("customerId", v === "__all__" ? null : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Tất cả" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tất cả KH</SelectItem>
                  {customers.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Tấn máy</Label>
              <Select value={params.machineTon ? String(params.machineTon) : "__all__"} onValueChange={(v) => setP("machineTon", v === "__all__" ? null : Number(v))}>
                <SelectTrigger><SelectValue placeholder="Tất cả" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tất cả tấn máy</SelectItem>
                  {MACHINE_TONS.map((t) => <SelectItem key={t} value={String(t)}>{t}T</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="includeForecasts"
              checked={params.includeForecasts}
              onCheckedChange={(v) => setP("includeForecasts", !!v)}
            />
            <Label htmlFor="includeForecasts" className="cursor-pointer">Bao gồm đơn dự báo (Forecast)</Label>
          </div>
          <div className="flex items-center gap-4">
            <Button onClick={handleCalculate} disabled={capaMutation.isPending}>
              {capaMutation.isPending ? "Đang tính..." : "Tính CAPA"}
            </Button>
            {hasCalculated && (
              <p className="text-sm text-muted-foreground">
                Giờ máy sẵn có: <strong>{(params.workingDays * params.shiftsPerDay * params.hoursPerShift * (1 - params.downtimePercent / 100)).toFixed(1)}h</strong> / tháng
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      {hasCalculated && (
        <div className="space-y-4">
          {/* Summary KPI */}
          <div className="grid grid-cols-3 gap-4">
            <Card className="border-green-200">
              <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Trung bình hiệu suất</CardTitle></CardHeader>
              <CardContent><p className="text-2xl font-bold">{avgUtil.toFixed(1)}%</p></CardContent>
            </Card>
            <Card className={warningCount > 0 ? "border-yellow-300" : "border-green-200"}>
              <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Cảnh báo (85–100%)</CardTitle></CardHeader>
              <CardContent><p className={`text-2xl font-bold ${warningCount > 0 ? "text-yellow-600" : "text-green-600"}`}>{warningCount} nhóm</p></CardContent>
            </Card>
            <Card className={overloadedCount > 0 ? "border-red-300" : "border-green-200"}>
              <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Quá tải (&gt;100%)</CardTitle></CardHeader>
              <CardContent><p className={`text-2xl font-bold ${overloadedCount > 0 ? "text-red-600" : "text-green-600"}`}>{overloadedCount} nhóm</p></CardContent>
            </Card>
          </div>

          {results.length === 0 && (
            <div className="text-center py-12 text-muted-foreground border rounded-md">
              Không có dữ liệu đơn hàng trong tháng {params.month} hoặc chưa có CT hiệu lực.
            </div>
          )}

          {results.map((r) => (
            <Card key={r.machineTon} className={`border ${statusColor(r.status)}`}>
              <CardContent className="pt-4 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-bold">{r.machineTon}T</span>
                    <Badge
                      variant={r.status === "red" ? "destructive" : r.status === "yellow" ? "outline" : "default"}
                    >
                      {r.status === "red" ? "Quá tải" : r.status === "yellow" ? "Cảnh báo" : "Bình thường"}
                    </Badge>
                  </div>
                  <div className="flex gap-4 text-sm text-muted-foreground">
                    <span>Sẵn có: <strong>{r.availableHours}h</strong></span>
                    <span>Cần: <strong>{r.requiredHours}h</strong></span>
                    {r.overloadHours > 0 && <span className="text-red-600">Dư: <strong>+{r.overloadHours}h</strong></span>}
                  </div>
                </div>
                {utilBar(r.utilizationPct)}
                {r.status !== "green" && (
                  <div className="text-sm font-medium">
                    💡 <strong>Gợi ý:</strong> {r.suggestedAction}
                  </div>
                )}

                {/* Detail toggle */}
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-xs"
                  onClick={() => setExpandedTon(expandedTon === r.machineTon ? null : r.machineTon)}
                >
                  {expandedTon === r.machineTon ? "▲ Ẩn chi tiết" : `▼ Xem chi tiết (${r.lineDetails.length} dòng)`}
                </Button>

                {expandedTon === r.machineTon && (
                  <div className="rounded border overflow-x-auto mt-2">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Số PO</TableHead>
                          <TableHead>Sản phẩm</TableHead>
                          <TableHead className="text-right">SL</TableHead>
                          <TableHead className="text-right">Cavity</TableHead>
                          <TableHead className="text-right">CT (s)</TableHead>
                          <TableHead className="text-right">Giờ cần</TableHead>
                          <TableHead>Ghi chú</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {r.lineDetails.map((l: any, i: number) => (
                          <TableRow key={i} className={!l.hasCT ? "bg-orange-50" : ""}>
                            <TableCell className="font-mono text-xs">{l.orderNo}</TableCell>
                            <TableCell>{l.productName}</TableCell>
                            <TableCell className="text-right">{l.quantity?.toLocaleString("vi-VN")}</TableCell>
                            <TableCell className="text-right">{l.cavity}</TableCell>
                            <TableCell className="text-right font-mono">{l.cycleTimeSeconds > 0 ? l.cycleTimeSeconds + "s" : "—"}</TableCell>
                            <TableCell className="text-right font-medium">{l.requiredHours}h</TableCell>
                            <TableCell className="text-xs text-orange-600">{l.noCTWarning ?? ""}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
