import { useState } from "react";
import { useListAuditLogs } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { History, RefreshCw } from "lucide-react";

const ACTIONS = [
  "login", "login_failed", "logout",
  "create", "update", "delete",
  "lock", "unlock", "reset_password", "update_permissions",
];

const MODULES = [
  "auth", "users", "roles", "rolePermissions",
  "departments", "positions", "employees", "taskAssignments",
];

const actionColor = (action: string) => {
  if (action === "login") return "bg-green-100 text-green-800";
  if (action === "logout") return "bg-slate-100 text-slate-700";
  if (action === "login_failed") return "bg-red-100 text-red-800";
  if (action === "create") return "bg-blue-100 text-blue-800";
  if (action === "update" || action === "update_permissions") return "bg-yellow-100 text-yellow-800";
  if (action === "delete") return "bg-red-100 text-red-800";
  if (action === "lock") return "bg-orange-100 text-orange-800";
  if (action === "unlock") return "bg-teal-100 text-teal-800";
  if (action === "reset_password") return "bg-purple-100 text-purple-800";
  return "bg-gray-100 text-gray-700";
};

export function AuditLog() {
  const [action, setAction] = useState("__all__");
  const [moduleName, setModuleName] = useState("__all__");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const params: Record<string, string | number> = { limit: 200 };
  if (action && action !== "__all__") params.action = action;
  if (moduleName && moduleName !== "__all__") params.moduleName = moduleName;
  if (from) params.from = from;
  if (to) params.to = to;

  const { data: logs = [], isLoading, refetch } = useListAuditLogs({ ...params } as any);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="w-6 h-6 text-slate-600" />
          <h1 className="text-2xl font-bold">Nhật ký hệ thống (Audit Log)</h1>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          <RefreshCw className="w-4 h-4 mr-1" /> Làm mới
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Bộ lọc</CardTitle>
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-36">
              <Label className="text-xs">Hành động</Label>
              <Select value={action} onValueChange={setAction}>
                <SelectTrigger><SelectValue placeholder="Tất cả" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tất cả</SelectItem>
                  {ACTIONS.map((a) => (
                    <SelectItem key={a} value={a}>{a}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-36">
              <Label className="text-xs">Phân hệ</Label>
              <Select value={moduleName} onValueChange={setModuleName}>
                <SelectTrigger><SelectValue placeholder="Tất cả" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__all__">Tất cả</SelectItem>
                  {MODULES.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Từ ngày</Label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            </div>
            <div>
              <Label className="text-xs">Đến ngày</Label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center py-6 text-muted-foreground">Đang tải...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-44">Thời gian</TableHead>
                  <TableHead>Người dùng</TableHead>
                  <TableHead>Hành động</TableHead>
                  <TableHead>Phân hệ</TableHead>
                  <TableHead>Bản ghi</TableHead>
                  <TableHead>IP</TableHead>
                  <TableHead>Dữ liệu mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString("vi-VN")}
                    </TableCell>
                    <TableCell className="font-medium text-sm">{log.username}</TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${actionColor(log.action)}`}>
                        {log.action}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm">{log.moduleName}</TableCell>
                    <TableCell className="text-sm font-mono">{log.recordId ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{log.ipAddress ?? "—"}</TableCell>
                    <TableCell className="text-xs text-muted-foreground max-w-[200px] truncate">
                      {log.newValue ?? "—"}
                    </TableCell>
                  </TableRow>
                ))}
                {logs.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Không có dữ liệu
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
