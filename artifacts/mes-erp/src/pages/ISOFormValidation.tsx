import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { getISOForm, scanISOForm } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, AlertTriangle, Factory, ExternalLink, RefreshCw } from "lucide-react";
import { format } from "date-fns";

const STATUS_LABELS: Record<string, string> = {
  draft: "Nháp",
  pending_approval: "Chờ phê duyệt",
  effective: "Đang hiệu lực",
  obsolete: "Đã lỗi thời",
  expired: "Đã hết hạn",
};

function determineResult(form: any): { result: "Valid" | "Expired" | "Obsolete" | "Invalid"; color: string; Icon: any; label: string; message: string } {
  if (form.status === "obsolete") return {
    result: "Obsolete", color: "text-destructive", Icon: XCircle,
    label: "BIỂU MẪU LỖI THỜI", message: "Biểu mẫu này đã lỗi thời. Không được sử dụng.",
  };
  if (form.status === "expired") return {
    result: "Expired", color: "text-destructive", Icon: XCircle,
    label: "BIỂU MẪU HẾT HẠN", message: "Biểu mẫu này đã hết hạn. Vui lòng liên hệ bộ phận QC.",
  };
  if (form.status !== "effective") return {
    result: "Invalid", color: "text-yellow-600", Icon: AlertTriangle,
    label: "CHƯA HIỆU LỰC", message: "Biểu mẫu này chưa được phê duyệt hoặc chưa có hiệu lực.",
  };
  if (form.reviewDate && new Date(form.reviewDate) < new Date()) return {
    result: "Expired", color: "text-destructive", Icon: AlertTriangle,
    label: "QUÁ HẠN XEM XÉT", message: "Biểu mẫu quá hạn xem xét định kỳ. Liên hệ bộ phận QC để cập nhật.",
  };
  return {
    result: "Valid", color: "text-emerald-600", Icon: CheckCircle2,
    label: "HỢP LỆ - CÓ THỂ SỬ DỤNG", message: "Biểu mẫu này đang có hiệu lực và được phép sử dụng.",
  };
}

export function ISOFormValidation() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [form, setForm] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    // Record scan and get form info
    scanISOForm(id, { scannedBy: null, note: null })
      .then((data) => {
        setForm(data);
        setScanned(true);
      })
      .catch(() => {
        // fallback to just get
        getISOForm(id)
          .then(setForm)
          .catch(() => setError("Không tìm thấy biểu mẫu này."))
          .finally(() => setLoading(false));
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-secondary/20 flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <span className="text-muted-foreground">Đang kiểm tra hiệu lực...</span>
      </div>
    </div>
  );

  if (error || !form) return (
    <div className="min-h-screen bg-secondary/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardContent className="pt-8 pb-8 flex flex-col items-center gap-4 text-center">
          <XCircle className="h-16 w-16 text-destructive" />
          <h2 className="text-xl font-bold text-destructive">Không tìm thấy biểu mẫu</h2>
          <p className="text-muted-foreground">{error ?? "Mã QR không hợp lệ hoặc biểu mẫu không tồn tại."}</p>
        </CardContent>
      </Card>
    </div>
  );

  const { result, color, Icon, label, message } = determineResult(form);
  const isValid = result === "Valid";

  return (
    <div className="min-h-screen bg-secondary/20 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Header */}
        <div className="flex items-center justify-center gap-2 text-muted-foreground">
          <Factory className="h-5 w-5" />
          <span className="text-sm font-medium">MES/ERP — Kiểm tra hiệu lực biểu mẫu ISO</span>
        </div>

        {/* Validity Banner */}
        <Card className={`border-2 ${isValid ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30" : "border-destructive bg-destructive/5"}`}>
          <CardContent className="pt-6 pb-6 flex flex-col items-center gap-3 text-center">
            <Icon className={`h-16 w-16 ${color}`} />
            <h2 className={`text-2xl font-black tracking-wide ${color}`}>{label}</h2>
            <p className="text-sm text-muted-foreground">{message}</p>
          </CardContent>
        </Card>

        {/* Form Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Thông tin biểu mẫu</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-start">
              <span className="text-sm text-muted-foreground">Mã biểu mẫu</span>
              <span className="font-mono font-bold">{form.formCode}</span>
            </div>
            <div className="flex justify-between items-start">
              <span className="text-sm text-muted-foreground">Tên biểu mẫu</span>
              <span className="font-medium text-right max-w-[60%]">{form.formName}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Phòng ban</span>
              <Badge variant="outline">{form.department}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Tiêu chuẩn</span>
              <span className="text-sm font-medium">{form.isoStandard}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Phiên bản</span>
              <Badge variant="secondary">v{form.version}</Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Trạng thái</span>
              <Badge variant={isValid ? "default" : "destructive"}>{STATUS_LABELS[form.status] ?? form.status}</Badge>
            </div>
            <div className="border-t pt-3 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Ngày hiệu lực</span>
                <span className="text-sm font-medium">{form.effectiveDate ? format(new Date(form.effectiveDate), "dd/MM/yyyy") : "—"}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Ngày xem xét lại</span>
                <span className={`text-sm font-medium ${form.reviewDate && new Date(form.reviewDate) < new Date() ? "text-destructive" : ""}`}>
                  {form.reviewDate ? format(new Date(form.reviewDate), "dd/MM/yyyy") : "—"}
                  {form.reviewDate && new Date(form.reviewDate) < new Date() ? " (quá hạn)" : ""}
                </span>
              </div>
              {form.approver && (
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Người phê duyệt</span>
                  <span className="text-sm font-medium">{form.approver}</span>
                </div>
              )}
            </div>
            {form.notes && (
              <div className="border-t pt-3">
                <p className="text-xs text-muted-foreground">{form.notes}</p>
              </div>
            )}
            {form.fileUrl && (
              <div className="border-t pt-3">
                <Button variant="outline" size="sm" className="w-full" asChild>
                  <a href={form.fileUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 h-3.5 w-3.5" />Tải xuống biểu mẫu
                  </a>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Scan timestamp */}
        <div className="text-center text-xs text-muted-foreground">
          Kiểm tra lúc {format(new Date(), "HH:mm:ss — dd/MM/yyyy")}
          {scanned && " · Đã ghi nhật ký quét"}
        </div>

        <Button variant="outline" className="w-full" onClick={() => window.location.reload()}>
          <RefreshCw className="mr-2 h-4 w-4" />Kiểm tra lại
        </Button>
      </div>
    </div>
  );
}
