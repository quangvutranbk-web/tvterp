import { useListProductionOrders, useUpdateProductionOrder, getListProductionOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

const COLUMNS = [
  { key: "planned", title: "Đã lên kế hoạch", color: "border-slate-400" },
  { key: "running", title: "Đang sản xuất", color: "border-blue-500" },
  { key: "completed", title: "Hoàn thành", color: "border-emerald-500" },
  { key: "cancelled", title: "Đã hủy", color: "border-red-500" },
];

export function ProductionPlanning() {
  const qc = useQueryClient();
  const { data: orders, isLoading } = useListProductionOrders();
  const updateMut = useUpdateProductionOrder();

  const moveTo = async (o: any, status: string) => {
    await updateMut.mutateAsync({
      id: o.id,
      data: {
        ...o, status,
        startDate: typeof o.startDate === "string" ? o.startDate : new Date(o.startDate).toISOString(),
        endDate: typeof o.endDate === "string" ? o.endDate : new Date(o.endDate).toISOString(),
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListProductionOrdersQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Kế hoạch sản xuất (Kanban)</h2>
      <div className="grid grid-cols-4 gap-4">
        {COLUMNS.map((col, idx) => {
          const items = (orders ?? []).filter((o: any) => o.status === col.key);
          return (
            <Card key={col.key} className={`border-t-4 ${col.color}`}>
              <CardHeader className="pb-3"><CardTitle className="text-sm flex items-center justify-between">{col.title}<Badge variant="secondary">{items.length}</Badge></CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {items.map((o: any) => (
                  <div key={o.id} className="rounded-md border bg-card p-3 hover:shadow-md transition">
                    <div className="font-mono text-xs text-muted-foreground">{o.code}</div>
                    <div className="font-semibold text-sm mt-1">{o.productName}</div>
                    <div className="text-xs text-muted-foreground mt-1">Máy: {o.machineCode ?? "-"}</div>
                    <div className="text-xs mt-1">Tiến độ: <span className="text-emerald-600 font-bold">{o.okQty}</span>/{o.targetQty}</div>
                    <div className="text-xs text-muted-foreground mt-1">{format(new Date(o.startDate), "dd/MM")} → {format(new Date(o.endDate), "dd/MM")}</div>
                    <div className="flex justify-between mt-2">
                      {idx > 0 ? <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveTo(o, COLUMNS[idx - 1].key)}><ChevronLeft className="h-3 w-3" /></Button> : <span />}
                      {idx < COLUMNS.length - 1 ? <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => moveTo(o, COLUMNS[idx + 1].key)}><ChevronRight className="h-3 w-3" /></Button> : <span />}
                    </div>
                  </div>
                ))}
                {items.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">Trống</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
