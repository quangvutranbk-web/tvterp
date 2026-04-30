import { useState } from "react";
import { useListProductionOrders, useListMachines } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { differenceInDays, addDays, format, startOfDay } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_COLOR: Record<string, { bg: string; text: string; badge: "default" | "secondary" | "outline" | "destructive" }> = {
  planned:   { bg: "bg-slate-400",   text: "text-white", badge: "secondary" },
  running:   { bg: "bg-blue-500",    text: "text-white", badge: "default" },
  completed: { bg: "bg-emerald-500", text: "text-white", badge: "outline" },
  cancelled: { bg: "bg-red-400",     text: "text-white", badge: "destructive" },
};

const STATUS_LABEL: Record<string, string> = {
  planned: "Đã lên KH", running: "Đang chạy", completed: "Hoàn thành", cancelled: "Đã hủy",
};

const DAYS = 21;

export function Gantt() {
  const [offset, setOffset] = useState(0);
  const { data: orders } = useListProductionOrders();
  const { data: machines } = useListMachines();

  const today = startOfDay(new Date());
  const start = addDays(today, -3 + offset * DAYS);
  const end = addDays(start, DAYS - 1);
  const dayList = Array.from({ length: DAYS }, (_, i) => addDays(start, i));

  if (!orders || !machines) return <div className="p-4">Đang tải...</div>;

  const machineRows = machines.map((m: any) => ({
    machine: m,
    orders: orders.filter((o: any) => o.machineId === m.id),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Gantt — Lịch sản xuất</h2>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setOffset((o) => o - 1)}><ChevronLeft className="h-4 w-4" /></Button>
          <span className="text-sm font-medium px-2">
            {format(start, "dd/MM")} – {format(end, "dd/MM/yyyy")}
          </span>
          <Button variant="outline" size="icon" onClick={() => setOffset((o) => o + 1)}><ChevronRight className="h-4 w-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setOffset(0)}>Hôm nay</Button>
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full border-collapse" style={{ minWidth: 900 }}>
            <thead>
              <tr>
                <th className="text-left text-xs font-semibold py-2 pr-3 w-44 border-b">Máy</th>
                {dayList.map((d) => {
                  const isToday = d.getTime() === today.getTime();
                  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <th
                      key={d.toISOString()}
                      className={`text-center text-[10px] pb-2 border-b border-l w-9 ${
                        isToday ? "bg-blue-100 dark:bg-blue-900 font-bold text-blue-700 dark:text-blue-300" :
                        isWeekend ? "text-muted-foreground/50" : ""
                      }`}
                    >
                      <div>{format(d, "dd")}</div>
                      <div className="text-[9px] text-muted-foreground">{["CN","T2","T3","T4","T5","T6","T7"][d.getDay()]}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {machineRows.map(({ machine, orders: mOrders }) => (
                <tr key={machine.id}>
                  <td className="pr-3 py-2 border-b text-sm align-top">
                    <div className="font-mono font-semibold">{machine.code}</div>
                    <div className="text-xs text-muted-foreground">{machine.tonnage}T · {machine.name}</div>
                  </td>
                  {dayList.map((d) => {
                    const isToday = d.getTime() === today.getTime();
                    const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                    const ordersOnDay = mOrders.filter((o: any) => {
                      const s = startOfDay(new Date(o.plannedStart));
                      const e = startOfDay(new Date(o.plannedEnd));
                      return d >= s && d <= e;
                    });
                    const o = ordersOnDay[0];
                    const c = o ? (STATUS_COLOR[o.status] ?? STATUS_COLOR.planned) : null;
                    const isStartDay = o ? startOfDay(new Date(o.plannedStart)).getTime() === d.getTime() : false;
                    const isEndDay = o ? startOfDay(new Date(o.plannedEnd)).getTime() === d.getTime() : false;
                    return (
                      <td
                        key={d.toISOString()}
                        className={`border-b border-l h-10 p-0 ${isToday ? "bg-blue-50/60 dark:bg-blue-950/30" : isWeekend ? "bg-muted/30" : ""}`}
                        title={o ? `${o.code} — ${o.productName ?? ""} (${STATUS_LABEL[o.status] ?? o.status})` : undefined}
                      >
                        {c && (
                          <div className={`mx-px h-6 my-2 ${c.bg} ${isStartDay ? "rounded-l ml-1" : ""} ${isEndDay ? "rounded-r mr-1" : ""} flex items-center overflow-hidden`}>
                            {isStartDay && <span className={`text-[9px] px-1 font-mono truncate ${c.text} leading-none`}>{o.code}</span>}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              {machineRows.length === 0 && (
                <tr><td colSpan={DAYS + 1} className="text-center py-8 text-muted-foreground text-sm">Không có máy nào</td></tr>
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-4">
        {Object.entries(STATUS_COLOR).map(([k, c]) => (
          <div key={k} className="flex items-center gap-2 text-xs">
            <div className={`w-4 h-3 rounded ${c.bg}`} />
            <span>{STATUS_LABEL[k]}</span>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Chi tiết lệnh sản xuất</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-1">
            {orders
              .filter((o: any) => {
                const s = startOfDay(new Date(o.startDate));
                const e = startOfDay(new Date(o.endDate));
                return e >= start && s <= end;
              })
              .map((o: any) => {
                const c = STATUS_COLOR[o.status] ?? STATUS_COLOR.planned;
                return (
                  <div key={o.id} className="flex items-center gap-3 py-1.5 text-sm border-b last:border-0">
                    <div className={`w-2 h-5 rounded-full shrink-0 ${c.bg}`} />
                    <span className="font-mono text-xs w-32 shrink-0">{o.code}</span>
                    <span className="flex-1 truncate">{o.productName}</span>
                    <span className="text-xs text-muted-foreground w-24 shrink-0">{(o as any).machineCode ?? "—"}</span>
                    <Badge variant={c.badge} className="text-[10px] shrink-0">{STATUS_LABEL[o.status]}</Badge>
                    <span className="text-xs text-muted-foreground shrink-0">{format(new Date(o.startDate), "dd/MM")} → {format(new Date(o.endDate), "dd/MM")}</span>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
