import { useState } from "react";
import { useListISOForms, useScanISOForm, getListISOFormsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, AlertTriangle, Search, QrCode, ScanLine } from "lucide-react";
import { format } from "date-fns";

const STATUS_LABELS: Record<string, string> = {
  draft: "Nháp",
  pending_approval: "Chờ phê duyệt",
  effective: "Đang hiệu lực",
  obsolete: "Đã lỗi thời",
  expired: "Đã hết hạn",
};

function determineResult(form: any): { result: string; color: string; Icon: any; label: string; message: string } {
  if (form.status === "obsolete") return {
    result: "Obsolete", color: "text-destructive", Icon: XCircle,
    label: "LỖI THỜI", message: "Biểu mẫu đã lỗi thời, không được sử dụng.",
  };
  if (form.status === "expired") return {
    result: "Expired", color: "text-destructive", Icon: XCircle,
    label: "HẾT HẠN", message: "Biểu mẫu đã hết hạn.",
  };
  if (form.status !== "effective") return {
    result: "Invalid", color: "text-yellow-600", Icon: AlertTriangle,
    label: "CHƯA HIỆU LỰC", message: "Biểu mẫu chưa được phê duyệt hoặc chưa có hiệu lực.",
  };
  if (form.reviewDate && new Date(form.reviewDate) < new Date()) return {
    result: "Expired", color: "text-destructive", Icon: AlertTriangle,
    label: "QUÁ HẠN XEM XÉT", message: "Biểu mẫu quá hạn xem xét định kỳ. Cần cập nhật.",
  };
  return {
    result: "Valid", color: "text-emerald-600", Icon: CheckCircle2,
    label: "HỢP LỆ", message: "Biểu mẫu đang có hiệu lực và được phép sử dụng.",
  };
}

export function ISOValidateSearch() {
  const qc = useQueryClient();
  const { data: forms } = useListISOForms();
  const scanMut = useScanISOForm();
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;
    const found = forms?.find((f) => f.formCode.toLowerCase() === query.trim().toLowerCase());
    if (!found) { setNotFound(true); setResult(null); return; }
    setNotFound(false);
    const scanned = await scanMut.mutateAsync({ id: found.id, data: {} });
    await qc.invalidateQueries({ queryKey: getListISOFormsQueryKey() });
    setResult({ ...scanned, ...(determineResult(found)) });
  };

  const validity = result ? determineResult(result) : null;

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3">
        <ScanLine className="h-7 w-7 text-primary" />
        <h2 className="text-2xl font-bold tracking-tight">Kiểm Tra Hiệu Lực Biểu Mẫu</h2>
      </div>
      <p className="text-muted-foreground text-sm">Nhập mã biểu mẫu để kiểm tra tình trạng hiệu lực. Kết quả sẽ được ghi vào nhật ký quét.</p>

      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-3">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              placeholder="Nhập mã biểu mẫu, VD: ISO-QC-0001"
              className="font-mono"
            />
            <Button onClick={handleSearch} disabled={scanMut.isPending}>
              <Search className="mr-2 h-4 w-4" />Kiểm tra
            </Button>
          </div>
        </CardContent>
      </Card>

      {notFound && (
        <Card className="border-destructive/50">
          <CardContent className="pt-6 flex items-center gap-3">
            <XCircle className="h-8 w-8 text-destructive shrink-0" />
            <div>
              <div className="font-bold text-destructive">Không tìm thấy biểu mẫu</div>
              <div className="text-sm text-muted-foreground">Mã biểu mẫu "{query}" không tồn tại trong hệ thống.</div>
            </div>
          </CardContent>
        </Card>
      )}

      {result && validity && (
        <Card className={`border-2 ${validity.result === "Valid" ? "border-emerald-500" : "border-destructive"}`}>
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-start gap-4">
              <validity.Icon className={`h-12 w-12 shrink-0 ${validity.color}`} />
              <div>
                <div className={`text-xl font-black ${validity.color}`}>{validity.label}</div>
                <div className="text-sm text-muted-foreground mt-1">{validity.message}</div>
              </div>
            </div>
            <div className="border-t pt-4 grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-muted-foreground">Mã:</span> <span className="font-mono font-bold">{result.formCode}</span></div>
              <div><span className="text-muted-foreground">Phiên bản:</span> <Badge variant="secondary">v{result.version}</Badge></div>
              <div className="col-span-2"><span className="text-muted-foreground">Tên:</span> <span className="font-medium">{result.formName}</span></div>
              <div><span className="text-muted-foreground">Phòng ban:</span> <Badge variant="outline">{result.department}</Badge></div>
              <div><span className="text-muted-foreground">Tiêu chuẩn:</span> {result.isoStandard}</div>
              <div><span className="text-muted-foreground">Trạng thái:</span> <Badge variant={validity.result === "Valid" ? "default" : "destructive"}>{STATUS_LABELS[result.status] ?? result.status}</Badge></div>
              {result.effectiveDate && <div><span className="text-muted-foreground">Hiệu lực từ:</span> {format(new Date(result.effectiveDate), "dd/MM/yyyy")}</div>}
              {result.reviewDate && <div><span className="text-muted-foreground">Xem xét lại:</span> <span className={new Date(result.reviewDate) < new Date() ? "text-destructive font-medium" : ""}>{format(new Date(result.reviewDate), "dd/MM/yyyy")}</span></div>}
              {result.approver && <div><span className="text-muted-foreground">Người duyệt:</span> {result.approver}</div>}
            </div>
            <div className="text-xs text-muted-foreground border-t pt-2">Kiểm tra lúc {format(new Date(), "HH:mm:ss dd/MM/yyyy")} · Đã ghi vào nhật ký</div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle className="text-sm">Danh sách biểu mẫu đang hoạt động</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-1">
            {forms?.filter((f) => f.status === "effective").map((f) => {
              const v = determineResult(f);
              return (
                <div key={f.id} className="flex items-center justify-between py-1.5 px-2 rounded hover:bg-accent cursor-pointer" onClick={() => { setQuery(f.formCode); setResult(null); setNotFound(false); }}>
                  <div className="flex items-center gap-2">
                    <v.Icon className={`h-4 w-4 shrink-0 ${v.color}`} />
                    <span className="font-mono text-sm font-semibold">{f.formCode}</span>
                    <span className="text-sm text-muted-foreground truncate max-w-xs">{f.formName}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">{f.department}</Badge>
                    {f.reviewDate && new Date(f.reviewDate) < new Date() && <Badge variant="destructive" className="text-xs">Quá hạn</Badge>}
                  </div>
                </div>
              );
            })}
            {(forms?.filter((f) => f.status === "effective").length ?? 0) === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Chưa có biểu mẫu nào đang hiệu lực.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
