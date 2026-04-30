import { useGetMachinesRealtime } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Activity, Target, CheckCircle2, XCircle, Clock, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";

export function MachinesRealtime() {
  const { data: machines, isLoading } = useGetMachinesRealtime({ query: { refetchInterval: 5000 } as any });

  if (isLoading) return <div>Đang tải dữ liệu realtime...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          Giám Sát Realtime
        </h2>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
          </span>
          Cập nhật mỗi 5s
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {machines?.map((m) => {
          const isRunning = m.status === 'running';
          const oeeColor = m.oeePercent > 80 ? 'text-chart-1' : m.oeePercent > 60 ? 'text-chart-4' : 'text-destructive';
          
          return (
            <Card key={m.id} className={cn("overflow-hidden transition-all duration-500", isRunning ? "border-primary/50 shadow-md shadow-primary/10" : "opacity-80")}>
              <div className={cn("h-1 w-full", isRunning ? "bg-primary animate-pulse" : m.status === 'maintenance' ? "bg-chart-4" : "bg-destructive")} />
              <CardContent className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold font-mono">{m.code}</h3>
                    <p className="text-sm text-muted-foreground">{m.name} ({m.tonnage}T)</p>
                  </div>
                  <Badge variant={isRunning ? "default" : "destructive"} className={cn("uppercase tracking-wider", isRunning && "animate-pulse")}>
                    {isRunning ? "Đang chạy" : m.status === 'maintenance' ? "Bảo trì" : "Dừng"}
                  </Badge>
                </div>

                <div className="space-y-4">
                  <div className="bg-secondary/50 rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Sản phẩm hiện tại</p>
                    <p className="font-medium truncate" title={m.currentProductName || 'Không có'}>{m.currentProductName || '—'}</p>
                    <p className="text-sm text-muted-foreground font-mono">{m.currentProductSku || '—'}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><Target className="h-3 w-3" /> Mục tiêu</p>
                      <p className="font-mono text-lg">{m.targetQty || 0}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="h-3 w-3" /> Cycle Time</p>
                      <p className="font-mono text-lg">{m.cycleTimeSec}s</p>
                    </div>
                  </div>

                  {isRunning && (m.targetQty ?? 0) > 0 && (
                    <div>
                      <div className="flex justify-between text-xs text-muted-foreground mb-1">
                        <span>Tiến độ</span>
                        <span className="font-mono">{m.okQty} / {m.targetQty} ({Math.round((m.okQty / (m.targetQty!)) * 100)}%)</span>
                      </div>
                      <Progress value={(m.okQty / (m.targetQty!)) * 100} className="h-2" />
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border/50">
                    <div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> OK</p>
                      <p className="font-mono text-xl font-bold text-emerald-600">{m.okQty}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1"><XCircle className="h-3 w-3 text-destructive" /> NG</p>
                      <p className="font-mono text-xl font-bold text-destructive">{m.ngQty}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground flex items-center gap-1 justify-end"><Gauge className="h-3 w-3" /> OEE</p>
                      <p className={cn("font-mono text-xl font-bold", oeeColor)}>{m.oeePercent}%</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}