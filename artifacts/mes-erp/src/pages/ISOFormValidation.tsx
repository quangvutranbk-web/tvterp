import { useParams } from "wouter";
import { useValidateISOFormByCode } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CheckCircle2, XCircle, AlertTriangle, Clock, Factory,
  RefreshCw, User, Calendar, FileText, Building2, ShieldCheck, Info
} from "lucide-react";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

const DEPT_LABELS: Record<string, string> = {
  QC: "Chất lượng (QC)",
  PROD: "Sản xuất",
  WH: "Kho hàng",
  MNT: "Bảo trì",
  HR: "Nhân sự",
  FIN: "Tài chính",
  PUR: "Mua hàng",
};

type ScanOutcome = {
  key: "valid" | "expired" | "obsolete" | "pending" | "draft" | "not_found";
  bg: string;
  border: string;
  textColor: string;
  icon: React.ReactNode;
  headline: string;
  subline: string;
  badgeVariant: "default" | "destructive" | "outline" | "secondary";
};

function getOutcome(scanResult: string, status: string): ScanOutcome {
  if (scanResult === "Valid") {
    return {
      key: "valid",
      bg: "bg-emerald-600",
      border: "border-emerald-600",
      textColor: "text-emerald-700",
      icon: <CheckCircle2 className="h-16 w-16 text-white" />,
      headline: "CÒN HIỆU LỰC",
      subline: "ĐƯỢC PHÉP SỬ DỤNG",
      badgeVariant: "default",
    };
  }
  if (scanResult === "Pending") {
    return {
      key: "pending",
      bg: "bg-yellow-500",
      border: "border-yellow-500",
      textColor: "text-yellow-700",
      icon: <Clock className="h-16 w-16 text-white" />,
      headline: "CHỜ PHÊ DUYỆT",
      subline: "KHÔNG ĐƯỢC SỬ DỤNG",
      badgeVariant: "outline",
    };
  }
  if (scanResult === "Draft") {
    return {
      key: "draft",
      bg: "bg-yellow-500",
      border: "border-yellow-500",
      textColor: "text-yellow-700",
      icon: <AlertTriangle className="h-16 w-16 text-white" />,
      headline: "BẢN NHÁP",
      subline: "KHÔNG ĐƯỢC SỬ DỤNG",
      badgeVariant: "secondary",
    };
  }
  if (scanResult === "Obsolete" || status === "obsolete") {
    return {
      key: "obsolete",
      bg: "bg-red-600",
      border: "border-red-600",
      textColor: "text-red-700",
      icon: <XCircle className="h-16 w-16 text-white" />,
      headline: "ĐÃ THAY THẾ / LỖI THỜI",
      subline: "KHÔNG ĐƯỢC SỬ DỤNG",
      badgeVariant: "destructive",
    };
  }
  // Expired
  return {
    key: "expired",
    bg: "bg-red-600",
    border: "border-red-600",
    textColor: "text-red-700",
    icon: <XCircle className="h-16 w-16 text-white" />,
    headline: "KHÔNG CÒN HIỆU LỰC",
    subline: "KHÔNG ĐƯỢC SỬ DỤNG",
    badgeVariant: "destructive",
  };
}

function InfoRow({ label, value, highlight }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div className={`flex justify-between items-start gap-2 py-2.5 border-b border-gray-100 last:border-0 ${highlight ? "bg-red-50 -mx-4 px-4" : ""}`}>
      <span className="text-sm text-gray-500 shrink-0">{label}</span>
      <span className={`text-sm font-medium text-right max-w-[65%] ${highlight ? "text-red-600 font-semibold" : "text-gray-800"}`}>{value}</span>
    </div>
  );
}

export function ISOFormValidation() {
  const params = useParams<{ formCode: string }>();
  const formCode = decodeURIComponent(params.formCode ?? "");

  const { data: form, isLoading, error, refetch } = useValidateISOFormByCode(
    formCode,
    { query: { enabled: !!formCode, retry: 1 } as any }
  );

  if (!formCode) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <XCircle className="h-16 w-16 text-red-500 mx-auto" />
          <h2 className="text-xl font-bold text-gray-800">Mã QR không hợp lệ</h2>
          <p className="text-gray-500 text-sm">Vui lòng quét lại mã QR trên biểu mẫu.</p>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4">
          <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
          <p className="text-gray-500 font-medium">Đang xác thực biểu mẫu…</p>
          <p className="text-gray-400 text-xs font-mono">{formCode}</p>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="bg-red-600 rounded-t-2xl p-8 flex flex-col items-center gap-3 text-white text-center">
            <XCircle className="h-16 w-16" />
            <h2 className="text-2xl font-black tracking-wide">KHÔNG TÌM THẤY</h2>
            <p className="text-red-100 text-sm">Mã QR không hợp lệ hoặc biểu mẫu đã bị xóa khỏi hệ thống.</p>
          </div>
          <div className="bg-white rounded-b-2xl shadow-lg p-5 text-center space-y-3">
            <p className="text-xs text-gray-400 font-mono break-all">{formCode}</p>
            <Button variant="outline" className="w-full" onClick={() => refetch()}>
              <RefreshCw className="mr-2 h-4 w-4" />Thử lại
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const scanResult = (form as any).scanResult as string;
  const outcome = getOutcome(scanResult, form.status);
  const isOverdueReview = form.reviewDate && new Date(form.reviewDate) < new Date();
  const latestRevision = form.revisions?.[0];

  const statusLabels: Record<string, string> = {
    draft: "Bản nháp",
    pending_approval: "Chờ phê duyệt",
    effective: "Đang hiệu lực",
    obsolete: "Đã thay thế / lỗi thời",
    expired: "Hết hạn",
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Factory Header */}
      <div className="bg-gray-800 text-white px-4 py-2.5 flex items-center gap-2">
        <Factory className="h-4 w-4 text-gray-300" />
        <span className="text-xs text-gray-300 font-medium tracking-wide uppercase">Xác thực biểu mẫu ISO — MES/ERP Nhà máy</span>
      </div>

      <div className="max-w-sm mx-auto pb-8">
        {/* Result Banner — large, prominent */}
        <div className={`${outcome.bg} px-6 py-10 flex flex-col items-center gap-3 text-white text-center`}>
          {outcome.icon}
          <div>
            <h1 className="text-3xl font-black tracking-wider leading-tight">{outcome.headline}</h1>
            <p className="text-lg font-bold tracking-widest opacity-90 mt-1">{outcome.subline}</p>
          </div>
          <div className="mt-2 bg-white/20 rounded-xl px-4 py-2 text-center">
            <p className="font-mono font-bold text-xl">{form.formCode}</p>
            <p className="text-sm opacity-90 mt-0.5">Phiên bản {form.version}</p>
          </div>
        </div>

        {/* Form Name Banner */}
        <div className={`bg-white border-l-4 ${outcome.border} px-4 py-3`}>
          <p className="text-sm text-gray-500">Tên biểu mẫu</p>
          <p className="font-semibold text-gray-900 leading-snug mt-0.5">{form.formName}</p>
        </div>

        {/* Main Info Card */}
        <div className="bg-white mx-3 mt-3 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b flex items-center gap-2">
            <FileText className="h-4 w-4 text-gray-400" />
            <span className="text-sm font-semibold text-gray-700">Thông tin biểu mẫu</span>
          </div>
          <div className="px-4">
            <InfoRow label="Mã biểu mẫu" value={<span className="font-mono font-bold text-blue-700">{form.formCode}</span>} />
            <InfoRow label="Bộ phận sử dụng" value={
              <Badge variant="outline" className="text-xs">{DEPT_LABELS[form.department] ?? form.department}</Badge>
            } />
            <InfoRow label="Tiêu chuẩn" value={form.isoStandard} />
            <InfoRow label="Phiên bản hiện tại" value={
              <Badge variant="secondary">v{form.version}</Badge>
            } />
            <InfoRow label="Trạng thái" value={
              <Badge variant={outcome.badgeVariant}>{statusLabels[form.status] ?? form.status}</Badge>
            } />
          </div>
        </div>

        {/* Dates Card */}
        <div className="bg-white mx-3 mt-3 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 bg-gray-50 border-b flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-400" />
            <span className="text-sm font-semibold text-gray-700">Thời hạn hiệu lực</span>
          </div>
          <div className="px-4">
            <InfoRow
              label="Ngày tạo biểu mẫu"
              value={format(new Date(form.createdAt), "dd/MM/yyyy", { locale: vi })}
            />
            {latestRevision?.approvedAt && (
              <InfoRow
                label="Ngày phê duyệt"
                value={format(new Date(latestRevision.approvedAt), "dd/MM/yyyy", { locale: vi })}
              />
            )}
            <InfoRow
              label="Ngày phát hành / Hiệu lực"
              value={form.effectiveDate
                ? format(new Date(form.effectiveDate), "dd/MM/yyyy", { locale: vi })
                : <span className="text-gray-400 italic">Chưa phát hành</span>
              }
            />
            <InfoRow
              label="Ngày rà soát tiếp theo"
              value={
                form.reviewDate
                  ? <span className={isOverdueReview ? "text-red-600 font-bold" : ""}>
                      {format(new Date(form.reviewDate), "dd/MM/yyyy", { locale: vi })}
                      {isOverdueReview ? " ⚠ QUÁ HẠN" : ""}
                    </span>
                  : <span className="text-gray-400 italic">Chưa xác định</span>
              }
              highlight={!!isOverdueReview}
            />
          </div>
        </div>

        {/* Approver Card */}
        {(form.approver || latestRevision) && (
          <div className="bg-white mx-3 mt-3 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b flex items-center gap-2">
              <User className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-semibold text-gray-700">Phê duyệt & Thay đổi</span>
            </div>
            <div className="px-4">
              {form.approver && (
                <InfoRow label="Người phê duyệt" value={form.approver} />
              )}
              {latestRevision && (
                <>
                  <InfoRow label="Người thực hiện thay đổi" value={latestRevision.changedBy} />
                  <InfoRow label="Người duyệt thay đổi" value={latestRevision.approvedBy ?? <span className="text-gray-400 italic">—</span>} />
                  {latestRevision.changeDescription && (
                    <div className="py-2.5 border-b border-gray-100">
                      <p className="text-sm text-gray-500 mb-1">Ghi chú thay đổi phiên bản</p>
                      <p className="text-sm text-gray-800 bg-gray-50 rounded-lg p-2.5 italic">
                        "{latestRevision.changeDescription}"
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* Notes */}
        {form.notes && (
          <div className="bg-white mx-3 mt-3 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b flex items-center gap-2">
              <Info className="h-4 w-4 text-gray-400" />
              <span className="text-sm font-semibold text-gray-700">Ghi chú</span>
            </div>
            <div className="px-4 py-3">
              <p className="text-sm text-gray-600">{form.notes}</p>
            </div>
          </div>
        )}

        {/* ISO Standard Badge */}
        <div className="mx-3 mt-3 flex items-center justify-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3">
          <ShieldCheck className="h-5 w-5 text-blue-500 shrink-0" />
          <span className="text-sm text-blue-700 font-medium">{form.isoStandard} — Biểu mẫu được kiểm soát</span>
        </div>

        {/* Revision History (compact) */}
        {form.revisions && form.revisions.length > 0 && (
          <div className="bg-white mx-3 mt-3 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-gray-50 border-b">
              <span className="text-sm font-semibold text-gray-700">Lịch sử phiên bản ({form.revisions.length})</span>
            </div>
            <div className="divide-y divide-gray-100">
              {form.revisions.slice(0, 5).map((r) => (
                <div key={r.id} className="px-4 py-3">
                  <div className="flex items-center justify-between mb-1">
                    <Badge variant="outline" className="text-xs font-mono">v{r.version}</Badge>
                    {r.approvedAt && (
                      <span className="text-xs text-gray-400">{format(new Date(r.approvedAt), "dd/MM/yyyy")}</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700">{r.changeDescription}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Bởi: {r.changedBy}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Scan Timestamp + Refresh */}
        <div className="mx-3 mt-4 text-center space-y-2">
          <p className="text-xs text-gray-400">
            Đã quét lúc {format(new Date(), "HH:mm:ss — dd/MM/yyyy", { locale: vi })}
          </p>
          <p className="text-xs text-gray-400">Kết quả quét được lưu vào hệ thống</p>
          <Button
            variant="outline"
            className="w-full mt-2"
            onClick={() => refetch()}
          >
            <RefreshCw className="mr-2 h-4 w-4" />Quét lại
          </Button>
        </div>
      </div>
    </div>
  );
}
