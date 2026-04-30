import { useState } from "react";
import { useListPlanMonitoring } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AlertTriangle, CheckCircle, TrendingUp, Clock, ChevronDown, ChevronRight } from "lucide-react";

function PlanStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string }> = {
    ahead: { label: "Vượt KH", class: "bg-blue-100 text-blue-700" },
    on_track: { label: "Đúng tiến độ", class: "bg-green-100 text-green-700" },
    behind: { label: "Trễ KH", class: "bg-red-100 text-red-700" },
    completed: { label: "Hoàn thành", class: "bg-gray-100 text-gray-700" },
    not_started: { label: "Chưa bắt đầu", class: "bg-yellow-100 text-yellow-700" },
  };
  const cfg = map[status] ?? { label: status, class: "bg-muted text-muted-foreground" };
  return <Badge className={cfg.class}>{cfg.label}</Badge>;
}

export default function PlanMonitoring() {
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [expandedRow, setExpandedRow] = useState<number | null>(null);

  const { data: records = [], isLoading } = useListPlanMonitoring(
    { status: statusFilter !== "__all__" ? statusFilter : undefined },
    { query: { enabled: true } as any }
  );

  const behindCount = records.filter((r) => r.planStatus === "behind").length;
  const onTrackCount = records.filter((r) => r.planStatus === "on_track").length;
  const overtimeCount = records.filter((r) => r.needsOvertime).length;
  const completedCount = records.filter((r) => r.planStatus === "completed").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Giám sát tiến độ sản xuất</h1>
        <p className="text-muted-foreground">Theo dõi tiến độ lệnh sản xuất, cảnh báo trễ kế hoạch và gợi ý xử lý</p>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-xs text-muted-foreground">Đúng tiến độ</span>
            </div>
            <p className="text-2xl font-bold text-green-600">{onTrackCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-red-500" />
              <span className="text-xs text-muted-foreground">Trễ kế hoạch</span>
            </div>
            <p className="text-2xl font-bold text-red-600">{behindCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <Clock className="h-4 w-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">Cần tăng ca</span>
            </div>
            <p className="text-2xl font-bold text-orange-600">{overtimeCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Hoàn thành</span>
            </div>
            <p className="text-2xl font-bold">{completedCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex gap-4">
            <div className="space-y-1">
              <Label className="text-xs">Trạng thái</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tất cả</SelectItem>
                  <SelectItem value="behind">Trễ KH</SelectItem>
                  <SelectItem value="on_track">Đúng tiến độ</SelectItem>
                  <SelectItem value="ahead">Vượt KH</SelectItem>
                  <SelectItem value="running">Đang chạy</SelectItem>
                  <SelectItem value="completed">Hoàn thành</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Late Warning Banner */}
      {behindCount > 0 && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{behindCount} lệnh sản xuất đang trễ kế hoạch.</strong> Nhấn vào từng lệnh để xem gợi ý xử lý.
          </span>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardContent className="pt-4">
          {isLoading ? (
            <p className="text-center text-muted-foreground py-8">Đang tải...</p>
          ) : records.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Không có dữ liệu</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-6"></TableHead>
                  <TableHead>Lệnh SX</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Máy</TableHead>
                  <TableHead className="text-right">KH</TableHead>
                  <TableHead className="text-right">Thực tế</TableHead>
                  <TableHead className="text-right">Còn lại</TableHead>
                  <TableHead className="text-right">Hoàn thành</TableHead>
                  <TableHead>Tình trạng</TableHead>
                  <TableHead>Tăng ca</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {records.map((r) => (
                  <>
                    <TableRow
                      key={r.id}
                      className={`cursor-pointer ${r.planStatus === "behind" ? "bg-red-50 hover:bg-red-100" : "hover:bg-muted/50"}`}
                      onClick={() => setExpandedRow(expandedRow === r.id ? null : r.id)}
                    >
                      <TableCell>
                        {r.suggestions && r.suggestions.length > 0 ? (
                          expandedRow === r.id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
                        ) : null}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{r.productionOrderNo}</TableCell>
                      <TableCell>{r.productName ?? "—"}</TableCell>
                      <TableCell>{r.machineName ?? "—"}</TableCell>
                      <TableCell className="text-right">{r.plannedQty.toLocaleString()}</TableCell>
                      <TableCell className="text-right text-green-600">{r.actualQty.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{r.remainingQty.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${r.completionPct >= 100 ? "bg-green-500" : r.completionPct >= 80 ? "bg-yellow-500" : "bg-red-500"}`}
                              style={{ width: `${Math.min(r.completionPct, 100)}%` }}
                            />
                          </div>
                          <span className="text-sm font-medium">{r.completionPct}%</span>
                        </div>
                      </TableCell>
                      <TableCell><PlanStatusBadge status={r.planStatus} /></TableCell>
                      <TableCell>
                        {r.needsOvertime && (
                          <Badge className="bg-orange-100 text-orange-700">Cần tăng ca</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                    {expandedRow === r.id && r.suggestions && r.suggestions.length > 0 && (
                      <TableRow key={`${r.id}-exp`} className="bg-orange-50">
                        <TableCell colSpan={10} className="py-3">
                          <div className="pl-4">
                            <p className="text-sm font-semibold text-orange-700 mb-2">Gợi ý xử lý:</p>
                            <ul className="space-y-1">
                              {r.suggestions.map((s, i) => (
                                <li key={i} className="text-sm text-orange-700 flex items-center gap-2">
                                  <span className="w-5 h-5 rounded-full bg-orange-200 text-orange-800 text-xs flex items-center justify-center shrink-0">{i + 1}</span>
                                  {s}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
