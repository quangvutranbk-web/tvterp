import { useState } from "react";
import { useGetMrp } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { AlertTriangle, CheckCircle2, TrendingUp } from "lucide-react";
import { format } from "date-fns";

const PRIORITY_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  high: { label: "Cao", variant: "destructive" },
  normal: { label: "Thường", variant: "secondary" },
  low: { label: "Thấp", variant: "outline" },
};

const ORDER_TYPE_LABELS: Record<string, string> = {
  confirmed: "Đã chốt",
  forecast: "Dự báo",
};

export function MRPPlanning() {
  const { data: rows, isLoading, refetch } = useGetMrp();
  const [materialTypeFilter, setMaterialTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filtered = (rows ?? []).filter((r) => {
    if (materialTypeFilter !== "all" && r.materialType !== materialTypeFilter) return false;
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return r.productName.toLowerCase().includes(q) || r.materialCode.toLowerCase().includes(q) || r.poNumber.toLowerCase().includes(q) || r.materialName.toLowerCase().includes(q);
    }
    return true;
  });

  const shortageCount = (rows ?? []).filter((r) => r.status === "shortage").length;
  const okCount = (rows ?? []).filter((r) => r.status === "ok").length;
  const totalRequired = (rows ?? []).reduce((s, r) => s + r.requiredQty, 0);

  if (isLoading) return <div>Đang tải dữ liệu MRP...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Kế hoạch vật tư MRP</h2>
        <button
          className="text-sm text-muted-foreground hover:text-foreground underline"
          onClick={() => refetch()}
        >
          Tính lại
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><AlertTriangle className="h-5 w-5 text-red-500" /></div>
          <div className="text-2xl font-bold text-red-600">{shortageCount}</div>
          <div className="text-sm text-muted-foreground">Thiếu nguyên liệu</div>
        </Card>
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><CheckCircle2 className="h-5 w-5 text-green-500" /></div>
          <div className="text-2xl font-bold text-green-600">{okCount}</div>
          <div className="text-sm text-muted-foreground">Đủ nguyên liệu</div>
        </Card>
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><TrendingUp className="h-5 w-5 text-blue-500" /></div>
          <div className="text-2xl font-bold text-blue-600">{(rows ?? []).length}</div>
          <div className="text-sm text-muted-foreground">Dòng cần vật tư</div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Tìm đơn hàng, sản phẩm, NL..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
        <Select value={materialTypeFilter} onValueChange={setMaterialTypeFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả loại NL</SelectItem>
            <SelectItem value="self_material">Tự cấp</SelectItem>
            <SelectItem value="customer_material">Khách cấp</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả tình trạng</SelectItem>
            <SelectItem value="shortage">Thiếu</SelectItem>
            <SelectItem value="ok">Đủ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader><CardTitle>Chi tiết nhu cầu vật tư ({filtered.length} dòng)</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Đơn hàng (PO)</TableHead>
                <TableHead>Loại đơn</TableHead>
                <TableHead>Ưu tiên</TableHead>
                <TableHead>Hạn giao</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>SL đặt</TableHead>
                <TableHead>Nguyên liệu</TableHead>
                <TableHead>Loại NL</TableHead>
                <TableHead className="text-right">Cần</TableHead>
                <TableHead className="text-right">Tồn kho</TableHead>
                <TableHead className="text-right">Thiếu</TableHead>
                <TableHead>Tình trạng</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((r, idx) => {
                const pLabel = PRIORITY_LABELS[r.priority] ?? PRIORITY_LABELS.normal;
                return (
                  <TableRow
                    key={idx}
                    className={r.status === "shortage" ? "bg-red-50 dark:bg-red-950/20" : ""}
                  >
                    <TableCell className="font-mono text-sm">{r.poNumber}</TableCell>
                    <TableCell>
                      <Badge variant={r.orderType === "forecast" ? "outline" : "default"}>
                        {ORDER_TYPE_LABELS[r.orderType] ?? r.orderType}
                      </Badge>
                    </TableCell>
                    <TableCell><Badge variant={pLabel.variant}>{pLabel.label}</Badge></TableCell>
                    <TableCell className="text-sm">{r.dueDate ? format(new Date(r.dueDate), "dd/MM/yyyy") : "—"}</TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{r.productName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{r.productSku}</div>
                    </TableCell>
                    <TableCell className="text-right font-mono">{r.orderQty.toLocaleString("vi-VN")}</TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{r.materialName}</div>
                      <div className="text-xs text-muted-foreground font-mono">{r.materialCode}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={r.materialType === "customer_material" ? "secondary" : "outline"} className="text-xs">
                        {r.materialType === "customer_material" ? "Khách cấp" : "Tự cấp"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono">{r.requiredQty.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}</TableCell>
                    <TableCell className={`text-right font-mono ${r.availableQty < r.requiredQty ? "text-red-600" : "text-green-600"}`}>
                      {r.availableQty.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}
                    </TableCell>
                    <TableCell className={`text-right font-mono font-bold ${r.shortage > 0 ? "text-red-600" : "text-green-600"}`}>
                      {r.shortage > 0 ? `-${r.shortage.toLocaleString("vi-VN", { maximumFractionDigits: 3 })}` : "✓"}
                    </TableCell>
                    <TableCell>
                      {r.status === "shortage" ? (
                        <Badge variant="destructive">Thiếu</Badge>
                      ) : (
                        <Badge variant="outline" className="text-green-600 border-green-300">Đủ</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} className="text-center py-8 text-muted-foreground">
                    {(rows ?? []).length === 0 ? "Không có đơn hàng cần tính MRP (chưa có đơn hàng có BOM)" : "Không có dữ liệu khớp bộ lọc"}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {shortageCount > 0 && (
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/10">
          <CardHeader>
            <CardTitle className="text-red-700 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Cảnh báo thiếu nguyên liệu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1 text-sm">
              {(rows ?? [])
                .filter((r) => r.status === "shortage")
                .slice(0, 5)
                .map((r, idx) => (
                  <div key={idx} className="text-red-700">
                    • <strong>{r.materialName}</strong> ({r.materialCode}) — PO {r.poNumber}: cần thêm <strong>{r.shortage.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</strong> đơn vị
                  </div>
                ))}
              {(rows ?? []).filter((r) => r.status === "shortage").length > 5 && (
                <div className="text-red-500 text-xs">...và {(rows ?? []).filter((r) => r.status === "shortage").length - 5} dòng khác</div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
