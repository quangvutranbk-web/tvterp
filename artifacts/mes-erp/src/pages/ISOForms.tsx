import { useState, useRef } from "react";
import {
  useListISOForms, useCreateISOForm, useUpdateISOForm, useDeleteISOForm,
  getListISOFormsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2, QrCode, Eye, X, FileText, CheckCircle2, AlertTriangle, Clock, History } from "lucide-react";
import { format } from "date-fns";
import QRCodeLib from "qrcode";

const DEPT_OPTIONS = [
  { value: "QC", label: "Chất lượng (QC)" },
  { value: "PROD", label: "Sản xuất (PROD)" },
  { value: "WH", label: "Kho hàng (WH)" },
  { value: "MNT", label: "Bảo trì (MNT)" },
  { value: "HR", label: "Nhân sự (HR)" },
  { value: "FIN", label: "Tài chính (FIN)" },
  { value: "PUR", label: "Mua hàng (PUR)" },
];

const STATUS_LABELS: Record<string, string> = {
  draft: "Nháp",
  pending_approval: "Chờ duyệt",
  effective: "Hiệu lực",
  obsolete: "Lỗi thời",
  expired: "Hết hạn",
};
const STATUS_VARIANTS: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
  draft: "secondary",
  pending_approval: "outline",
  effective: "default",
  obsolete: "destructive",
  expired: "destructive",
};

function nextFormCode(dept: string, forms: any[]) {
  const prefix = `ISO-${dept}-`;
  const nums = forms
    .filter((f) => f.formCode.startsWith(prefix))
    .map((f) => parseInt(f.formCode.replace(prefix, ""), 10))
    .filter((n) => !isNaN(n));
  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `${prefix}${String(next).padStart(4, "0")}`;
}

type RevForm = { version: string; changeDescription: string; changedBy: string; approvedBy: string; approvedAt: string };
type ISOFormState = {
  formCode: string; formName: string; department: string; isoStandard: string;
  version: string; effectiveDate: string; reviewDate: string; status: string;
  approver: string; fileUrl: string; notes: string;
  revisions: RevForm[];
};
const emptyForm: ISOFormState = {
  formCode: "", formName: "", department: "QC", isoStandard: "ISO 9001:2015",
  version: "1.0", effectiveDate: "", reviewDate: "", status: "draft",
  approver: "", fileUrl: "", notes: "",
  revisions: [],
};

function QRCanvas({ value }: { value: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  if (typeof window !== "undefined" && value) {
    const fullUrl = `${window.location.origin}${import.meta.env.BASE_URL}iso-validate${value.replace("/iso-validate", "")}`;
    QRCodeLib.toCanvas(canvasRef.current, fullUrl, { width: 160, margin: 1 }, () => setReady(true));
  }
  return <canvas ref={canvasRef} className="rounded border" style={{ display: "block" }} />;
}

function QRDialog({ form, open, onClose }: { form: any; open: boolean; onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fullUrl = typeof window !== "undefined"
    ? `${window.location.origin}${import.meta.env.BASE_URL}iso-validate/${form?.id}`
    : "";
  const [qrReady, setQrReady] = useState(false);

  if (open && canvasRef.current && fullUrl) {
    QRCodeLib.toCanvas(canvasRef.current, fullUrl, { width: 200, margin: 2 }, () => setQrReady(true));
  }

  const handlePrint = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<html><body style="text-align:center;font-family:sans-serif;padding:20px">
      <h2>${form.formCode}</h2><p>${form.formName}</p>
      <img src="${dataUrl}" style="width:200px"/><br/>
      <small>Phiên bản ${form.version} · ${fullUrl}</small>
    </body></html>`);
    w.document.close();
    w.print();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Mã QR biểu mẫu</DialogTitle></DialogHeader>
        <div className="flex flex-col items-center gap-3 py-2">
          <canvas ref={canvasRef} className="rounded border" />
          <div className="text-center text-sm">
            <div className="font-bold">{form?.formCode}</div>
            <div className="text-muted-foreground">{form?.formName}</div>
            <div className="text-xs text-muted-foreground mt-1">Phiên bản {form?.version}</div>
          </div>
          <div className="text-xs text-muted-foreground break-all text-center max-w-[250px]">{fullUrl}</div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Đóng</Button>
          <Button onClick={handlePrint}><QrCode className="mr-2 h-4 w-4" />In QR</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HistoryDialog({ form, open, onClose }: { form: any; open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Lịch sử biểu mẫu — {form?.formCode}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"><History className="h-4 w-4" />Lịch sử chỉnh sửa ({form?.revisions?.length ?? 0})</h4>
            {form?.revisions?.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Phiên bản</TableHead>
                    <TableHead>Nội dung thay đổi</TableHead>
                    <TableHead>Người thay đổi</TableHead>
                    <TableHead>Người duyệt</TableHead>
                    <TableHead>Ngày duyệt</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {form.revisions.map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell><Badge variant="outline">{r.version}</Badge></TableCell>
                      <TableCell>{r.changeDescription}</TableCell>
                      <TableCell>{r.changedBy}</TableCell>
                      <TableCell>{r.approvedBy ?? "—"}</TableCell>
                      <TableCell>{r.approvedAt ? format(new Date(r.approvedAt), "dd/MM/yyyy") : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <p className="text-sm text-muted-foreground">Chưa có lịch sử chỉnh sửa.</p>}
          </div>
          <div>
            <h4 className="text-sm font-semibold mb-2 flex items-center gap-1"><QrCode className="h-4 w-4" />Lịch sử quét QR ({form?.usageLogs?.length ?? 0})</h4>
            {form?.usageLogs?.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Thời gian quét</TableHead>
                    <TableHead>Người quét</TableHead>
                    <TableHead>Kết quả</TableHead>
                    <TableHead>Ghi chú</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {form.usageLogs.slice(0, 20).map((l: any) => (
                    <TableRow key={l.id}>
                      <TableCell className="text-sm">{format(new Date(l.scannedAt), "dd/MM/yyyy HH:mm")}</TableCell>
                      <TableCell>{l.scannedBy ?? "Ẩn danh"}</TableCell>
                      <TableCell>
                        <Badge variant={l.result === "Valid" ? "default" : "destructive"}>{l.result === "Valid" ? "Hợp lệ" : l.result === "Expired" ? "Hết hạn" : "Lỗi thời"}</Badge>
                      </TableCell>
                      <TableCell>{l.note ?? "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <p className="text-sm text-muted-foreground">Chưa có lượt quét nào.</p>}
          </div>
        </div>
        <DialogFooter><Button onClick={onClose}>Đóng</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ISOForms() {
  const qc = useQueryClient();
  const { data: forms, isLoading } = useListISOForms();
  const createMut = useCreateISOForm();
  const updateMut = useUpdateISOForm();
  const deleteMut = useDeleteISOForm();
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<ISOFormState>(emptyForm);
  const [qrForm, setQrForm] = useState<any>(null);
  const [historyForm, setHistoryForm] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterDept, setFilterDept] = useState("all");
  const [search, setSearch] = useState("");
  const setF = (k: keyof ISOFormState, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleDeptChange = (dept: string) => {
    const newCode = editId === null ? nextFormCode(dept, forms ?? []) : form.formCode;
    setForm((f) => ({ ...f, department: dept, formCode: newCode }));
  };

  const openCreate = () => {
    const dept = "QC";
    setEditId(null);
    setForm({ ...emptyForm, formCode: nextFormCode(dept, forms ?? []), effectiveDate: new Date().toISOString().split("T")[0] });
    setOpen(true);
  };
  const openEdit = (f: any) => {
    setEditId(f.id);
    setForm({
      formCode: f.formCode, formName: f.formName, department: f.department,
      isoStandard: f.isoStandard, version: f.version, status: f.status,
      effectiveDate: f.effectiveDate ? f.effectiveDate.split("T")[0] : "",
      reviewDate: f.reviewDate ? f.reviewDate.split("T")[0] : "",
      approver: f.approver ?? "", fileUrl: f.fileUrl ?? "", notes: f.notes ?? "",
      revisions: f.revisions.map((r: any) => ({ version: r.version, changeDescription: r.changeDescription, changedBy: r.changedBy, approvedBy: r.approvedBy ?? "", approvedAt: r.approvedAt ? r.approvedAt.split("T")[0] : "" })),
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.formCode || !form.formName) return;
    const payload = {
      formCode: form.formCode, formName: form.formName, department: form.department,
      isoStandard: form.isoStandard, version: form.version, status: form.status,
      effectiveDate: form.effectiveDate ? new Date(form.effectiveDate).toISOString() : null,
      reviewDate: form.reviewDate ? new Date(form.reviewDate).toISOString() : null,
      approver: form.approver || null, fileUrl: form.fileUrl || null, notes: form.notes || null,
      revisions: form.revisions.filter((r) => r.changeDescription).map((r) => ({
        version: r.version, changeDescription: r.changeDescription, changedBy: r.changedBy,
        approvedBy: r.approvedBy || null, approvedAt: r.approvedAt ? new Date(r.approvedAt).toISOString() : null,
      })),
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload });
    else await createMut.mutateAsync({ data: payload });
    await qc.invalidateQueries({ queryKey: getListISOFormsQueryKey() });
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa biểu mẫu này và toàn bộ lịch sử?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListISOFormsQueryKey() });
  };

  const addRevision = () => setForm((f) => ({ ...f, revisions: [...f.revisions, { version: form.version, changeDescription: "", changedBy: "", approvedBy: "", approvedAt: "" }] }));
  const removeRevision = (i: number) => setForm((f) => ({ ...f, revisions: f.revisions.filter((_, j) => j !== i) }));
  const updateRevision = (i: number, k: keyof RevForm, v: string) => setForm((f) => ({ ...f, revisions: f.revisions.map((r, j) => j === i ? { ...r, [k]: v } : r) }));

  const totalForms = forms?.length ?? 0;
  const effectiveForms = forms?.filter((f) => f.status === "effective").length ?? 0;
  const expiredForms = forms?.filter((f) => {
    if (f.status === "expired") return true;
    if (f.status === "effective" && f.reviewDate && new Date(f.reviewDate) < new Date()) return true;
    return false;
  }).length ?? 0;
  const pendingForms = forms?.filter((f) => f.status === "pending_approval").length ?? 0;

  const filtered = (forms ?? []).filter((f) => {
    if (filterStatus !== "all" && f.status !== filterStatus) return false;
    if (filterDept !== "all" && f.department !== filterDept) return false;
    if (search && !f.formCode.toLowerCase().includes(search.toLowerCase()) && !f.formName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Quản Lý Biểu Mẫu ISO</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Tạo biểu mẫu</Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <FileText className="h-8 w-8 text-primary" />
          <div><div className="text-2xl font-bold">{totalForms}</div><div className="text-sm text-muted-foreground">Tổng biểu mẫu</div></div>
        </CardContent></Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-500" />
          <div><div className="text-2xl font-bold text-emerald-600">{effectiveForms}</div><div className="text-sm text-muted-foreground">Đang hiệu lực</div></div>
        </CardContent></Card>
        <Card className={expiredForms > 0 ? "border-destructive/50" : ""}>
          <CardContent className="pt-4 flex items-center gap-3">
            <AlertTriangle className={`h-8 w-8 ${expiredForms > 0 ? "text-destructive" : "text-muted-foreground"}`} />
            <div><div className={`text-2xl font-bold ${expiredForms > 0 ? "text-destructive" : ""}`}>{expiredForms}</div><div className="text-sm text-muted-foreground">Hết hạn / cần cập nhật</div></div>
          </CardContent>
        </Card>
        <Card><CardContent className="pt-4 flex items-center gap-3">
          <Clock className="h-8 w-8 text-yellow-500" />
          <div><div className="text-2xl font-bold text-yellow-600">{pendingForms}</div><div className="text-sm text-muted-foreground">Chờ phê duyệt</div></div>
        </CardContent></Card>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Input placeholder="Tìm mã, tên biểu mẫu..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Select value={filterDept} onValueChange={setFilterDept}>
          <SelectTrigger className="w-44"><SelectValue placeholder="Phòng ban" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả phòng ban</SelectItem>
            {DEPT_OPTIONS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex gap-1.5">
          {["all", "effective", "pending_approval", "draft", "expired", "obsolete"].map((s) => (
            <Button key={s} variant={filterStatus === s ? "default" : "outline"} size="sm" onClick={() => setFilterStatus(s)}>
              {s === "all" ? "Tất cả" : STATUS_LABELS[s]}
            </Button>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="pt-4">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã biểu mẫu</TableHead>
                <TableHead>Tên biểu mẫu</TableHead>
                <TableHead>Phòng ban</TableHead>
                <TableHead>Tiêu chuẩn</TableHead>
                <TableHead>Phiên bản</TableHead>
                <TableHead>Hiệu lực</TableHead>
                <TableHead>Xem xét lại</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((f) => {
                const isExpiredByDate = f.status === "effective" && f.reviewDate && new Date(f.reviewDate) < new Date();
                return (
                  <TableRow key={f.id} className={isExpiredByDate ? "bg-yellow-50 dark:bg-yellow-950/20" : ""}>
                    <TableCell className="font-mono font-bold text-sm">{f.formCode}</TableCell>
                    <TableCell>
                      <div className="font-medium">{f.formName}</div>
                      {f.approver && <div className="text-xs text-muted-foreground">Người duyệt: {f.approver}</div>}
                    </TableCell>
                    <TableCell><Badge variant="outline">{f.department}</Badge></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{f.isoStandard}</TableCell>
                    <TableCell><Badge variant="secondary">v{f.version}</Badge></TableCell>
                    <TableCell className="text-sm">{f.effectiveDate ? format(new Date(f.effectiveDate), "dd/MM/yyyy") : "—"}</TableCell>
                    <TableCell className="text-sm">
                      {f.reviewDate ? (
                        <span className={new Date(f.reviewDate) < new Date() ? "text-destructive font-medium" : ""}>
                          {format(new Date(f.reviewDate), "dd/MM/yyyy")}
                          {new Date(f.reviewDate) < new Date() ? " ⚠" : ""}
                        </span>
                      ) : "—"}
                    </TableCell>
                    <TableCell><Badge variant={STATUS_VARIANTS[f.status] ?? "secondary"}>{STATUS_LABELS[f.status] ?? f.status}</Badge></TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Xem lịch sử" onClick={() => setHistoryForm(f)}><History className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" title="Mã QR" onClick={() => setQrForm(f)}><QrCode className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(f)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(f.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {filtered.length === 0 && <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {qrForm && <QRDialog form={qrForm} open={!!qrForm} onClose={() => setQrForm(null)} />}
      {historyForm && <HistoryDialog form={historyForm} open={!!historyForm} onClose={() => setHistoryForm(null)} />}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật biểu mẫu" : "Tạo biểu mẫu ISO mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Phòng ban</Label>
                <Select value={form.department} onValueChange={handleDeptChange}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{DEPT_OPTIONS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Mã biểu mẫu</Label><Input value={form.formCode} onChange={(e) => setF("formCode", e.target.value)} /></div>
            </div>
            <div><Label>Tên biểu mẫu</Label><Input value={form.formName} onChange={(e) => setF("formName", e.target.value)} placeholder="Biểu mẫu kiểm tra chất lượng..." /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Tiêu chuẩn ISO</Label>
                <Select value={form.isoStandard} onValueChange={(v) => setF("isoStandard", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ISO 9001:2015">ISO 9001:2015</SelectItem>
                    <SelectItem value="ISO 14001:2015">ISO 14001:2015</SelectItem>
                    <SelectItem value="ISO 45001:2018">ISO 45001:2018</SelectItem>
                    <SelectItem value="IATF 16949">IATF 16949</SelectItem>
                    <SelectItem value="ISO 13485">ISO 13485</SelectItem>
                    <SelectItem value="Nội bộ">Nội bộ</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Phiên bản</Label><Input value={form.version} onChange={(e) => setF("version", e.target.value)} placeholder="1.0" /></div>
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Nháp</SelectItem>
                    <SelectItem value="pending_approval">Chờ duyệt</SelectItem>
                    <SelectItem value="effective">Hiệu lực</SelectItem>
                    <SelectItem value="obsolete">Lỗi thời</SelectItem>
                    <SelectItem value="expired">Hết hạn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Ngày hiệu lực</Label><Input type="date" value={form.effectiveDate} onChange={(e) => setF("effectiveDate", e.target.value)} /></div>
              <div><Label>Ngày xem xét lại</Label><Input type="date" value={form.reviewDate} onChange={(e) => setF("reviewDate", e.target.value)} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Người phê duyệt</Label><Input value={form.approver} onChange={(e) => setF("approver", e.target.value)} /></div>
              <div><Label>Link tải file (URL)</Label><Input value={form.fileUrl} onChange={(e) => setF("fileUrl", e.target.value)} placeholder="https://..." /></div>
            </div>
            <div><Label>Ghi chú</Label><Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} rows={2} /></div>

            <div className="border rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-semibold flex items-center gap-1"><History className="h-4 w-4" />Lịch sử phiên bản ({form.revisions.length})</Label>
                <Button type="button" variant="outline" size="sm" onClick={addRevision}><Plus className="mr-1 h-3 w-3" />Thêm</Button>
              </div>
              {form.revisions.map((r, i) => (
                <div key={i} className="grid grid-cols-[1fr_2fr_1fr_auto] gap-2 items-start border-b pb-2">
                  <Input placeholder="Phiên bản" value={r.version} onChange={(e) => updateRevision(i, "version", e.target.value)} />
                  <Input placeholder="Nội dung thay đổi" value={r.changeDescription} onChange={(e) => updateRevision(i, "changeDescription", e.target.value)} />
                  <Input placeholder="Người thay đổi" value={r.changedBy} onChange={(e) => updateRevision(i, "changedBy", e.target.value)} />
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeRevision(i)}><X className="h-4 w-4" /></Button>
                </div>
              ))}
              {form.revisions.length === 0 && <p className="text-sm text-muted-foreground">Chưa có lịch sử phiên bản.</p>}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
