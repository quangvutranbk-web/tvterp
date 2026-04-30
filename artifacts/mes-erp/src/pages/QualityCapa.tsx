import { useState } from "react";
import {
  useListQualityCapa, useCreateQualityCapa, useUpdateQualityCapa, useDeleteQualityCapa,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_OPTIONS = [
  { value: "open", label: "Mở" },
  { value: "in_progress", label: "Đang thực hiện" },
  { value: "waiting_verification", label: "Chờ xác nhận" },
  { value: "closed", label: "Đã đóng" },
];

const EFFECTIVENESS_OPTIONS = [
  { value: "pending", label: "Chưa đánh giá" },
  { value: "effective", label: "Hiệu quả" },
  { value: "not_effective", label: "Không hiệu quả" },
];

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "closed" ? "bg-green-100 text-green-700" :
    status === "in_progress" ? "bg-blue-100 text-blue-700" :
    status === "waiting_verification" ? "bg-yellow-100 text-yellow-700" :
    "bg-gray-100 text-gray-700";
  const label = STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
  return <Badge className={cls}>{label}</Badge>;
}

function EffectivenessBadge({ result }: { result: string }) {
  if (result === "effective") return <Badge className="bg-green-100 text-green-700 flex items-center gap-1 w-fit"><CheckCircle2 className="h-3 w-3" /> Hiệu quả</Badge>;
  if (result === "not_effective") return <Badge className="bg-red-100 text-red-700 flex items-center gap-1 w-fit"><XCircle className="h-3 w-3" /> Không HQ</Badge>;
  return <Badge className="bg-gray-100 text-gray-700 flex items-center gap-1 w-fit"><Clock className="h-3 w-3" /> Chưa đánh giá</Badge>;
}

type Form = {
  capaNo: string; linkedComplaintNo: string; linkedNcpNo: string;
  problemDescription: string; rootCause: string; temporaryAction: string;
  correctiveAction: string; preventiveAction: string; responsiblePerson: string;
  dueDate: string; effectivenessCheckDate: string; effectivenessResult: string;
  status: string; note: string;
  d1Team: string; d2Problem: string; d3Containment: string; d4RootCause: string;
  d5CorrectiveAction: string; d6Implement: string; d7Prevent: string; d8Closure: string;
};

const blank: Form = {
  capaNo: "", linkedComplaintNo: "", linkedNcpNo: "",
  problemDescription: "", rootCause: "", temporaryAction: "",
  correctiveAction: "", preventiveAction: "", responsiblePerson: "",
  dueDate: "", effectivenessCheckDate: "", effectivenessResult: "pending",
  status: "open", note: "",
  d1Team: "", d2Problem: "", d3Containment: "", d4RootCause: "",
  d5CorrectiveAction: "", d6Implement: "", d7Prevent: "", d8Closure: "",
};

export default function QualityCapa() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("__all__");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: rows = [], isLoading } = useListQualityCapa(
    { status: filterStatus !== "__all__" ? filterStatus : undefined },
    { query: {} as any }
  );

  const createMut = useCreateQualityCapa();
  const updateMut = useUpdateQualityCapa();
  const deleteMut = useDeleteQualityCapa();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["/api/quality-capa"] });
  }

  function openCreate() {
    const n = (rows.length + 1).toString().padStart(3, "0");
    setForm({ ...blank, capaNo: `CAPA-2026-${n}` });
    setEditId(null);
    setOpen(true);
  }

  function openEdit(row: typeof rows[0]) {
    setForm({
      capaNo: row.capaNo,
      linkedComplaintNo: row.linkedComplaintNo ?? "",
      linkedNcpNo: row.linkedNcpNo ?? "",
      problemDescription: row.problemDescription,
      rootCause: row.rootCause ?? "",
      temporaryAction: row.temporaryAction ?? "",
      correctiveAction: row.correctiveAction ?? "",
      preventiveAction: row.preventiveAction ?? "",
      responsiblePerson: row.responsiblePerson ?? "",
      dueDate: row.dueDate ?? "",
      effectivenessCheckDate: row.effectivenessCheckDate ?? "",
      effectivenessResult: row.effectivenessResult,
      status: row.status,
      note: row.note ?? "",
      d1Team: row.d1Team ?? "",
      d2Problem: row.d2Problem ?? "",
      d3Containment: row.d3Containment ?? "",
      d4RootCause: row.d4RootCause ?? "",
      d5CorrectiveAction: row.d5CorrectiveAction ?? "",
      d6Implement: row.d6Implement ?? "",
      d7Prevent: row.d7Prevent ?? "",
      d8Closure: row.d8Closure ?? "",
    });
    setEditId(row.id);
    setOpen(true);
  }

  function f(field: keyof Form) {
    return (v: string) => setForm((p) => ({ ...p, [field]: v }));
  }

  async function handleSave() {
    const payload = {
      capaNo: form.capaNo,
      linkedComplaintNo: form.linkedComplaintNo || null,
      linkedNcpNo: form.linkedNcpNo || null,
      problemDescription: form.problemDescription,
      rootCause: form.rootCause || null,
      temporaryAction: form.temporaryAction || null,
      correctiveAction: form.correctiveAction || null,
      preventiveAction: form.preventiveAction || null,
      responsiblePerson: form.responsiblePerson || null,
      dueDate: form.dueDate || null,
      effectivenessCheckDate: form.effectivenessCheckDate || null,
      effectivenessResult: form.effectivenessResult,
      status: form.status,
      note: form.note || null,
      d1Team: form.d1Team || null,
      d2Problem: form.d2Problem || null,
      d3Containment: form.d3Containment || null,
      d4RootCause: form.d4RootCause || null,
      d5CorrectiveAction: form.d5CorrectiveAction || null,
      d6Implement: form.d6Implement || null,
      d7Prevent: form.d7Prevent || null,
      d8Closure: form.d8Closure || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật CAPA" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã tạo CAPA mới" });
      }
      invalidate();
      setOpen(false);
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync({ id: deleteId });
      toast({ title: "Đã xóa CAPA" });
      invalidate();
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
    setDeleteId(null);
  }

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">CAPA / Báo cáo 8D</h1>
          <p className="text-sm text-muted-foreground">Hành động khắc phục và phòng ngừa theo phương pháp 8 bước</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Tạo CAPA
        </Button>
      </div>

      <div className="flex gap-3">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả trạng thái</SelectItem>
            {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số CAPA</TableHead>
                <TableHead>Khiếu nại LQ</TableHead>
                <TableHead>NCP LQ</TableHead>
                <TableHead>Mô tả vấn đề</TableHead>
                <TableHead>Người phụ trách</TableHead>
                <TableHead>Hạn xử lý</TableHead>
                <TableHead>Hiệu quả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Đang tải...</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              ) : rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-sm font-medium">{row.capaNo}</TableCell>
                  <TableCell className="font-mono text-xs">{row.linkedComplaintNo ?? "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{row.linkedNcpNo ?? "—"}</TableCell>
                  <TableCell className="max-w-xs truncate">{row.problemDescription}</TableCell>
                  <TableCell>{row.responsiblePerson ?? "—"}</TableCell>
                  <TableCell className={row.dueDate && row.dueDate < new Date().toISOString().slice(0, 10) && row.status !== "closed" ? "text-red-600 font-medium" : ""}>
                    {row.dueDate ?? "—"}
                  </TableCell>
                  <TableCell><EffectivenessBadge result={row.effectivenessResult} /></TableCell>
                  <TableCell><StatusBadge status={row.status} /></TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(row)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-red-500" onClick={() => setDeleteId(row.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật CAPA" : "Tạo CAPA mới"}</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="basic">
            <TabsList className="mb-4">
              <TabsTrigger value="basic">Thông tin chung</TabsTrigger>
              <TabsTrigger value="8d">Phân tích 8D</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Số CAPA *</Label>
                  <Input value={form.capaNo} onChange={(e) => f("capaNo")(e.target.value)} />
                </div>
                <div>
                  <Label>Trạng thái</Label>
                  <Select value={form.status} onValueChange={f("status")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Số khiếu nại liên quan</Label>
                  <Input value={form.linkedComplaintNo} onChange={(e) => f("linkedComplaintNo")(e.target.value)} placeholder="CC-2026-..." />
                </div>
                <div>
                  <Label>Số NCP liên quan</Label>
                  <Input value={form.linkedNcpNo} onChange={(e) => f("linkedNcpNo")(e.target.value)} placeholder="NCP-2026-..." />
                </div>
                <div>
                  <Label>Người phụ trách</Label>
                  <Input value={form.responsiblePerson} onChange={(e) => f("responsiblePerson")(e.target.value)} />
                </div>
                <div>
                  <Label>Hạn hoàn thành</Label>
                  <Input type="date" value={form.dueDate} onChange={(e) => f("dueDate")(e.target.value)} />
                </div>
                <div>
                  <Label>Ngày kiểm tra hiệu quả</Label>
                  <Input type="date" value={form.effectivenessCheckDate} onChange={(e) => f("effectivenessCheckDate")(e.target.value)} />
                </div>
                <div>
                  <Label>Kết quả hiệu quả</Label>
                  <Select value={form.effectivenessResult} onValueChange={f("effectivenessResult")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {EFFECTIVENESS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label>Mô tả vấn đề *</Label>
                <Textarea value={form.problemDescription} onChange={(e) => f("problemDescription")(e.target.value)} rows={3} />
              </div>
              <div>
                <Label>Nguyên nhân gốc rễ</Label>
                <Textarea value={form.rootCause} onChange={(e) => f("rootCause")(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Biện pháp tạm thời</Label>
                <Textarea value={form.temporaryAction} onChange={(e) => f("temporaryAction")(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Hành động khắc phục</Label>
                <Textarea value={form.correctiveAction} onChange={(e) => f("correctiveAction")(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Hành động phòng ngừa</Label>
                <Textarea value={form.preventiveAction} onChange={(e) => f("preventiveAction")(e.target.value)} rows={2} />
              </div>
              <div>
                <Label>Ghi chú</Label>
                <Textarea value={form.note} onChange={(e) => f("note")(e.target.value)} rows={2} />
              </div>
            </TabsContent>

            <TabsContent value="8d" className="space-y-4">
              {[
                { key: "d1Team" as keyof Form, label: "D1 – Nhóm giải quyết vấn đề" },
                { key: "d2Problem" as keyof Form, label: "D2 – Mô tả vấn đề" },
                { key: "d3Containment" as keyof Form, label: "D3 – Biện pháp kiểm soát tạm thời" },
                { key: "d4RootCause" as keyof Form, label: "D4 – Xác định nguyên nhân gốc rễ" },
                { key: "d5CorrectiveAction" as keyof Form, label: "D5 – Lựa chọn & xác nhận hành động khắc phục" },
                { key: "d6Implement" as keyof Form, label: "D6 – Thực hiện hành động khắc phục vĩnh viễn" },
                { key: "d7Prevent" as keyof Form, label: "D7 – Phòng ngừa tái phát" },
                { key: "d8Closure" as keyof Form, label: "D8 – Ghi nhận và đóng hồ sơ" },
              ].map(({ key, label }) => (
                <div key={key}>
                  <Label>{label}</Label>
                  <Textarea value={form[key]} onChange={(e) => f(key)(e.target.value)} rows={2} />
                </div>
              ))}
            </TabsContent>
          </Tabs>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editId ? "Lưu thay đổi" : "Tạo CAPA"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xác nhận xóa</DialogTitle></DialogHeader>
          <p>Bạn có chắc muốn xóa CAPA này không?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMut.isPending}>Xóa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
