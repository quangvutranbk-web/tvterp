import { useListProductionOrders, useListMachines } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { differenceInDays, addDays, format, startOfDay } from "date-fns";

const STATUS_COLOR: Record<string, string> = {
  planned: "bg-slate-400",
  running: "bg-blue-500",
  completed: "bg-emerald-500",
  cancelled: "bg-red-500",
};

export function Gantt() {
  const { data: orders } = useListProductionOrders();
  const { data: machines } = useListMachines();

  if (!orders || !machines) return <div>Đang tải...</div>;

  const today = startOfDay(new Date());
  const start = addDays(today, -3);
  const days = 21;
  const dayList = Array.from({ length: days }, (_, i) => addDays(start, i));

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Gantt — Lịch máy</h2>
      <Card>
        <CardHeader><CardTitle>Lịch sản xuất theo máy ({format(start, "dd/MM")} – {format(addDays(start, days - 1), "dd/MM")})</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[1000px]">
              <div className="grid" style={{ gridTemplateColumns: `200px repeat(${days}, minmax(40px, 1fr))` }}>
                <div className="text-xs font-semibold p-2">Máy</div>
                {dayList.map((d) => (
                  <div key={d.toISOString()} className={`text-[10px] text-center p-1 border-l ${d.getTime() === today.getTime() ? "bg-blue-50 dark:bg-blue-950 font-bold" : ""}`}>
                    <div>{format(d, "dd")}</div>
                    <div className="text-muted-foreground">{format(d, "MM")}</div>
                  </div>
                ))}
              </div>
              {machines.map((m: any) => {
                const machineOrders = orders.filter((o: any) => o.machineId === m.id);
                return (
                  <div key={m.id} className="grid border-t" style={{ gridTemplateColumns: `200px repeat(${days}, minmax(40px, 1fr))` }}>
                    <div className="p-2 text-sm font-medium">
                      <div className="font-mono">{m.code}</div>
                      <div className="text-xs text-muted-foreground">{m.tonnage}T</div>
                    </div>
                    <div className="relative col-start-2" style={{ gridColumn: `2 / span ${days}` }}>
                      <div className="grid h-full" style={{ gridTemplateColumns: `repeat(${days}, minmax(40px, 1fr))` }}>
                        {dayList.map((d) => (
                          <div key={d.toISOString()} className={`border-l h-12 ${d.getTime() === today.getTime() ? "bg-blue-50 dark:bg-blue-950" : ""}`} />
                        ))}
                      </div>
                      {machineOrders.map((o: any) => {
                        const oStart = startOfDay(new Date(o.startDate));
                        const oEnd = startOfDay(new Date(o.endDate));
                        const offset = differenceInDays(oStart, start);
                        const span = Math.max(1, differenceInDays(oEnd, oStart) + 1);
                        if (offset + span < 0 || offset > days) return null;
                        const clipOffset = Math.max(0, offset);
                        const clipSpan = Math.min(days - clipOffset, span - (clipOffset - offset));
                        if (clipSpan <= 0) return null;
                        return (
                          <div
                            key={o.id}
                            className={`absolute top-2 h-8 rounded text-white text-[10px] px-2 py-1 flex items-center font-mono shadow ${STATUS_COLOR[o.status] ?? "bg-slate-400"}`}
                            style={{ left: `${(clipOffset / days) * 100}%`, width: `${(clipSpan / days) * 100}%` }}
                            title={`${o.code} — ${o.productName}`}
                          >
                            <span className="truncate">{o.code}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex gap-4 mt-4 text-xs">
            {Object.entries(STATUS_COLOR).map(([k, c]) => <div key={k} className="flex items-center gap-2"><div className={`w-3 h-3 rounded ${c}`} />{k}</div>)}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
