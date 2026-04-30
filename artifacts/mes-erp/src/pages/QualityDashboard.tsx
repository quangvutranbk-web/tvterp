import { useGetQualityDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from "recharts";
import {
  AlertTriangle, XCircle, ShieldAlert, PackageX, Clock, BarChart3,
} from "lucide-react";

const COLORS = ["#3b82f6", "#ef4444", "#f59e0b", "#10b981", "#8b5cf6", "#ec4899"];

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#22c55e",
};

const SEVERITY_LABELS: Record<string, string> = {
  critical: "Nghiêm trọng",
  high: "Cao",
  medium: "Trung bình",
  low: "Thấp",
};

const STATUS_LABELS: Record<string, string> = {
  open: "Mở",
  in_progress: "Đang xử lý",
  waiting_verification: "Chờ xác nhận",
  closed: "Đã đóng",
  waiting_review: "Chờ xét duyệt",
  hold: "Giữ lại",
  rework: "Làm lại",
  scrap: "Hủy",
  use_as_is: "Dùng nguyên",
  return: "Trả về",
};

function KpiCard({
  title, value, unit, icon: Icon, color, alert,
}: {
  title: string;
  value: number;
  unit?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  alert?: boolean;
}) {
  return (
    <Card className={alert && value > 0 ? "border-red-300" : ""}>
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={`text-2xl font-bold ${alert && value > 0 ? "text-red-600" : ""}`}>
            {value.toLocaleString()}{unit && <span className="text-sm ml-1 font-normal">{unit}</span>}
          </p>
        </div>
        {alert && value > 0 && (
          <AlertTriangle className="h-5 w-5 text-red-500 ml-auto" />
        )}
      </CardContent>
    </Card>
  );
}

export default function QualityDashboard() {
  const { data, isLoading } = useGetQualityDashboard();

  if (isLoading) {
    return (
      <div className="p-6 text-center text-muted-foreground">Đang tải dữ liệu dashboard...</div>
    );
  }

  const d = data ?? {
    openComplaints: 0, overdueComplaints: 0, openNcp: 0,
    blockedLots: 0, capaOverdue: 0, totalNgQty: 0,
    complaintByCustomer: [], complaintByProduct: [], complaintBySeverity: [],
    ncpByStatus: [], capaByStatus: [],
  };

  const severityData = (d.complaintBySeverity as { severity: string; cnt: number }[]).map((r) => ({
    name: SEVERITY_LABELS[r.severity] ?? r.severity,
    value: Number(r.cnt),
    fill: SEVERITY_COLORS[r.severity] ?? "#6b7280",
  }));

  const ncpStatusData = (d.ncpByStatus as { status: string; cnt: number }[]).map((r) => ({
    name: STATUS_LABELS[r.status] ?? r.status,
    value: Number(r.cnt),
  }));

  const capaStatusData = (d.capaByStatus as { status: string; cnt: number }[]).map((r) => ({
    name: STATUS_LABELS[r.status] ?? r.status,
    value: Number(r.cnt),
  }));

  const customerData = (d.complaintByCustomer as { customerName: string | null; cnt: number }[]).map((r) => ({
    name: r.customerName ?? "Không xác định",
    count: Number(r.cnt),
  }));

  const productData = (d.complaintByProduct as { productName: string | null; cnt: number }[]).map((r) => ({
    name: r.productName ?? "Không xác định",
    count: Number(r.cnt),
  }));

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard Chất lượng</h1>
        <p className="text-muted-foreground text-sm">Tổng quan quản lý chất lượng toàn nhà máy</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard title="Khiếu nại đang mở" value={d.openComplaints} icon={AlertTriangle} color="bg-orange-500" alert />
        <KpiCard title="Khiếu nại quá hạn" value={d.overdueComplaints} icon={Clock} color="bg-red-500" alert />
        <KpiCard title="Sản phẩm KPH đang mở" value={d.openNcp} icon={PackageX} color="bg-amber-500" alert />
        <KpiCard title="Lô bị chặn giao hàng" value={d.blockedLots} icon={ShieldAlert} color="bg-red-600" alert />
        <KpiCard title="CAPA quá hạn" value={d.capaOverdue} icon={XCircle} color="bg-purple-600" alert />
        <KpiCard title="Tổng NG (tháng)" value={d.totalNgQty} unit="sp" icon={BarChart3} color="bg-blue-500" />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Severity Pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Khiếu nại theo mức độ</CardTitle>
          </CardHeader>
          <CardContent>
            {severityData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Không có dữ liệu
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={severityData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {severityData.map((entry, index) => (
                      <Cell key={index} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* NCP Status Pie */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sản phẩm KPH theo trạng thái</CardTitle>
          </CardHeader>
          <CardContent>
            {ncpStatusData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Không có dữ liệu
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={ncpStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {ncpStatusData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Complaint by Customer */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Khiếu nại theo khách hàng</CardTitle>
          </CardHeader>
          <CardContent>
            {customerData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Không có dữ liệu
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={customerData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" name="Số khiếu nại" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* CAPA Status */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">CAPA theo trạng thái</CardTitle>
          </CardHeader>
          <CardContent>
            {capaStatusData.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
                Không có dữ liệu
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={capaStatusData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {capaStatusData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend />
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Complaint by Product */}
      {productData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Khiếu nại theo sản phẩm (Top 10)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={productData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8b5cf6" name="Số khiếu nại" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
