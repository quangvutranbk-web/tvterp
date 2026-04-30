import { useState } from "react";
import {
  useListCycleTimeMasters,
  useCreateCycleTimeMaster,
  useUpdateCycleTimeMaster,
  useDeleteCycleTimeMaster,
  useApproveCycleTimeMaster,
} from "@workspace/api-client-react";
import type { CycleTimeMaster } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const STATUS_LABELS: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  draft:     { label: "Nháp",        variant: "secondary" },
  effective: { label: "Hiệu lực",    variant: "default" },
  obsolete:  { label: "Lỗi thời",   variant: "destructive" },
};

const MACHINE_TONS = [50, 80, 100, 120, 160, 200, 260, 320, 450, 650, 850, 1000];

const emptyForm = () => ({
  productId: null as number | null,
  internalProductCode: "",
  customerProductCode: "",
  productName: "",
  moldId: null as number | null,
  machineTon: 160,
  cavity: 1,
  cycleTimeSeconds: 0,
  effectiveDate: new Date().toISOString().slice(0, 10),
  version: 1,
  status: "draft",
  reasonForChange: "",
});

type FormState = ReturnType<typeof emptyForm>;

export function CycleTimeMaster() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("__all__");
  const [tonFilter, setTonFilter] = useState("__all__");
  const [openDialog, setOpenDialog] = useState(false);
  const [editItem, setEditItem] = useState<CycleTimeMaster | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [approveId, setApproveId] = useState<number | null>(null);
  const [approveBy, setApproveBy] = useState("admin");
  const [form, setForm] = useState<FormState>(emptyForm());

  const { data: ctList = [], refetch } = useListCycleTimeMasters({});
  const createMutation = useCreateCycleTimeMaster();
  const updateMutation = useUpdateCycleTimeMaster();
  const deleteMutation = useDeleteCycleTimeMaster();
  const approveMutation = useApproveCycleTimeMaster();

  const filtered = ctList.filter((ct) => {
    const matchStatus = statusFilter === "__all__" || ct.status === statusFilter;
    const matchTon = tonFilter === "__all__" || ct.machineTon === Number(tonFilter);
    const q = search.toLowerCase();
    const matchSearch = !q || [ct.productName, ct.internalProductCode, ct.customerProductCode].some((s) => (s ?? "").toLowerCase().includes(q));
    return matchStatus && matchTon && matchSearch;
  });

  function openCreate() {
    setForm(emptyForm());
    setEditItem(null);
    setOpenDialog(true);
  }

  function openEdit(ct: CycleTimeMaster) {
    setForm({
      productId: ct.productId ?? null,
      internalProductCode: ct.internalProductCode ?? "",
      customerProductCode: ct.customerProductCode ?? "",
      productName: ct.productName,
      moldId: ct.moldId ?? null,
      machineTon: ct.machineTon,
      cavity: ct.cavity,
      cycleTimeSeconds: ct.cycleTimeSeconds,
      effectiveDate: ct.effectiveDate ? new Date(ct.effectiveDate).toISOString().slice(0, 10) : "",
      version: ct.version,
      status: ct.status,
      reasonForChange: ct.reasonForChange ?? "",
    });
    setEditItem(ct);
    setOpenDialog(true);
  }

  function setField<K extends keyof FormState>(key: K, val: FormState[K]) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  async function handleSave() {
    const payload = {
      ...form,
      cycleTimeSeconds: Number(form.cycleTimeSeconds),
      machineTon: Number(form.machineTon),
      cavity: Number(form.cavity),
      version: Number(form.version),
      effectiveDate: new Date(form.effectiveDate).toISOString(),
    };
    try {
      if (editItem) {
        await updateMutation.mutateAsync({ id: editItem.id, data: payload });
      } else {
        await createMutation.mutateAsync({ data: payload });
      }
      setOpenDialog(false);
      refetch();
    } catch (e: any) {
      alert("Lỗi: " + (e?.message ?? ""));
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    await deleteMutation.mutateAsync({ id: deleteId });
    setDeleteId(null);
    refetch();
  }

  async function handleApprove() {
    if (!approveId) return;
    await approveMutation.mutateAsync({ id: approveId, data: { approvedBy: approveBy } });
    setApproveId(null);
    refetch();
  }

  // Group stats
  const effectiveCount = ctList.filter((ct) => ct.status === "effective").length;
  const draftCount = ctList.filter((ct) => ct.status === "draft").length;
  const obsoleteCount = ctList.filter((ct) => ct.status === "obsolete").length;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Quản lý Cycle Time (CT)</h1>
        <Button onClick={openCreate}>+ Thêm Cycle Time</Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Hiệu lực</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-green-600">{effectiveCount}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Nháp</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-yellow-600">{draftCount}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1 pt-3"><CardTitle className="text-sm text-muted-foreground">Lỗi thời</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-gray-400">{obsoleteCount}</p></CardContent>
        </Card>
      </div>

      <div className="flex gap-3 flex-wrap">
        <Input className="max-w-xs" placeholder="Tìm theo tên SP, mã nội bộ…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả trạng thái</SelectItem>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={tonFilter} onValueChange={setTonFilter}>
          <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả tấn máy</SelectItem>
            {MACHINE_TONS.map((t) => <SelectItem key={t} value={String(t)}>{t}T</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã nội bộ</TableHead>
              <TableHead>Mã KH</TableHead>
              <TableHead>Tên sản phẩm</TableHead>
              <TableHead className="text-center">Tấn máy</TableHead>
              <TableHead className="text-center">Cavity</TableHead>
              <TableHead className="text-center">CT (giây)</TableHead>
              <TableHead className="text-center">Hiệu suất (pcs/h)</TableHead>
              <TableHead className="text-center">Phiên bản</TableHead>
              <TableHead>Ngày hiệu lực</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Duyệt bởi</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 && (
              <TableRow><TableCell colSpan={12} className="text-center text-muted-foreground py-8">Chưa có dữ liệu Cycle Time</TableCell></TableRow>
            )}
            {filtered.map((ct) => {
              const st = STATUS_LABELS[ct.status] ?? { label: ct.status, variant: "secondary" as const };
              const pcsPerHour = ct.cycleTimeSeconds > 0 ? Math.round((3600 / ct.cycleTimeSeconds) * ct.cavity) : 0;
              return (
                <TableRow key={ct.id} className={ct.status === "obsolete" ? "opacity-50" : ""}>
                  <TableCell className="font-mono text-sm">{ct.internalProductCode}</TableCell>
                  <TableCell className="font-mono text-sm">{ct.customerProductCode}</TableCell>
                  <TableCell className="font-medium">{ct.productName}</TableCell>
                  <TableCell className="text-center">{ct.machineTon}T</TableCell>
                  <TableCell className="text-center">{ct.cavity}</TableCell>
                  <TableCell className="text-center font-mono">{ct.cycleTimeSeconds}s</TableCell>
                  <TableCell className="text-center text-blue-600 font-medium">{pcsPerHour}</TableCell>
                  <TableCell className="text-center">v{ct.version}</TableCell>
                  <TableCell className="text-sm">{ct.effectiveDate ? new Date(ct.effectiveDate).toLocaleDateString("vi-VN") : ""}</TableCell>
                  <TableCell><Badge variant={st.variant}>{st.label}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{ct.approvedBy ?? ""}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {ct.status === "draft" && (
                        <Button size="sm" variant="default" className="text-xs" onClick={() => { setApproveId(ct.id); setApproveBy("admin"); }}>Duyệt</Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => openEdit(ct)}>Sửa</Button>
                      <Button size="sm" variant="destructive" onClick={() => setDeleteId(ct.id)}>Xoá</Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {/* CREATE / EDIT DIALOG */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editItem ? "Sửa Cycle Time" : "Thêm Cycle Time mới"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="space-y-1 col-span-2">
              <Label>Tên sản phẩm *</Label>
              <Input value={form.productName} onChange={(e) => setField("productName", e.target.value)} placeholder="VD: Nắp bình phun sương" />
            </div>
            <div className="space-y-1">
              <Label>Mã SP nội bộ</Label>
              <Input value={form.internalProductCode} onChange={(e) => setField("internalProductCode", e.target.value)} placeholder="NP-001" />
            </div>
            <div className="space-y-1">
              <Label>Mã SP khách hàng</Label>
              <Input value={form.customerProductCode} onChange={(e) => setField("customerProductCode", e.target.value)} placeholder="STO-NP-001" />
            </div>
            <div className="space-y-1">
              <Label>Tấn máy *</Label>
              <Select value={String(form.machineTon)} onValueChange={(v) => setField("machineTon", Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MACHINE_TONS.map((t) => <SelectItem key={t} value={String(t)}>{t}T</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Số cavity *</Label>
              <Input type="number" min={1} value={form.cavity} onChange={(e) => setField("cavity", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Cycle Time (giây) *</Label>
              <Input type="number" min={0} step={0.1} value={form.cycleTimeSeconds} onChange={(e) => setField("cycleTimeSeconds", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Năng suất ước tính</Label>
              <Input readOnly className="bg-muted text-blue-600 font-medium"
                value={form.cycleTimeSeconds > 0
                  ? `${Math.round((3600 / form.cycleTimeSeconds) * form.cavity)} pcs/h`
                  : "—"}
              />
            </div>
            <div className="space-y-1">
              <Label>Ngày hiệu lực *</Label>
              <Input type="date" value={form.effectiveDate} onChange={(e) => setField("effectiveDate", e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label>Phiên bản</Label>
              <Input type="number" min={1} value={form.version} onChange={(e) => setField("version", Number(e.target.value))} />
            </div>
            <div className="space-y-1">
              <Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setField("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Nháp</SelectItem>
                  <SelectItem value="effective">Hiệu lực</SelectItem>
                  <SelectItem value="obsolete">Lỗi thời</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="col-span-2 space-y-1">
              <Label>Lý do thay đổi</Label>
              <Textarea rows={2} value={form.reasonForChange} onChange={(e) => setField("reasonForChange", e.target.value)} placeholder="Ghi chú lý do tạo phiên bản mới..." />
            </div>
          </div>
          <Separator />
          <p className="text-xs text-muted-foreground">
            * Lưu ý: Khi CT thay đổi, hãy tạo phiên bản MỚI với phiên bản cao hơn — không sửa CT cũ đang hiệu lực.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenDialog(false)}>Huỷ</Button>
            <Button onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
              {editItem ? "Cập nhật" : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* APPROVE DIALOG */}
      <Dialog open={!!approveId} onOpenChange={() => setApproveId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Duyệt Cycle Time</DialogTitle>
            <DialogDescription>
              Khi duyệt, CT cũ (Hiệu lực) cùng sản phẩm + tấn máy sẽ trở thành Lỗi thời.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>Người duyệt</Label>
              <Input value={approveBy} onChange={(e) => setApproveBy(e.target.value)} placeholder="Tên người duyệt" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveId(null)}>Huỷ</Button>
            <Button onClick={handleApprove} disabled={approveMutation.isPending}>Xác nhận duyệt</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DELETE */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xoá</AlertDialogTitle>
            <AlertDialogDescription>Xoá Cycle Time này? Hành động không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Xoá</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
