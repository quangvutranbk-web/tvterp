import { useState } from "react";
import {
  useListNcp, useCreateNcp, useUpdateNcp, useDeleteNcp,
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
import { Plus, Pencil, Trash2, ShieldAlert, Unlock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const STATUS_OPTIONS = [
  { value: "waiting_review", label: "Chờ xét duyệt" },
  { value: "hold", label: "Giữ lại (Hold)" },
  { value: "rework", label: "Làm lại (Rework)" },
  { value: "scrap", label: "Hủy (Scrap)" },
  { value: "use_as_is", label: "Dùng nguyên" },
  { value: "return", label: "Trả về NCC" },
  { value: "closed", label: "Đã đóng" },
];

const SOURCE_OPTIONS = [
  { value: "in_process_qc", label: "QC trong chuyền" },
  { value: "final_qc", label: "QC thành phẩm" },
  { value: "customer_complaint", label: "Khiếu nại KH" },
  { value: "warehouse", label: "Kho hàng" },
  { value: "delivery", label: "Giao hàng" },
];

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "hold" ? "bg-red-100 text-red-700" :
    status === "scrap" ? "bg-gray-100 text-gray-700" :
    status === "rework" ? "bg-yellow-100 text-yellow-700" :
    status === "closed" ? "bg-green-100 text-green-700" :
    status === "use_as_is" ? "bg-blue-100 text-blue-700" :
    "bg-orange-100 text-orange-700";
  const label = STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
  return <Badge className={cls}>{label}</Badge>;
}

type Form = {
  ncpNo: string; source: string; productName: string; lotNo: string;
  quantity: string; defectType: string; description: string; detectedBy: string;
  location: string; status: string; dispositionDecision: string; dispositionNote: string;
  approvedBy: string; deliveryBlocked: boolean; relatedComplaintNo: string;
  linkedCapa: string; actionTaken: string; verifiedBy: string;
};

const blank: Form = {
  ncpNo: "", source: "in_process_qc", productName: "", lotNo: "",
  quantity: "1", defectType: "", description: "", detectedBy: "",
  location: "", status: "waiting_review", dispositionDecision: "", dispositionNote: "",
  approvedBy: "", deliveryBlocked: true, relatedComplaintNo: "",
  linkedCapa: "", actionTaken: "", verifiedBy: "",
};

export default function NonConformingProducts() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("__all__");
  const [filterSource, setFilterSource] = useState("__all__");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: rows = [], isLoading } = useListNcp(
    {
      status: filterStatus !== "__all__" ? filterStatus : undefined,
      source: filterSource !== "__all__" ? filterSource : undefined,
    },
    { query: {} as any }
  );

  const createMut = useCreateNcp();
  const updateMut = useUpdateNcp();
  const deleteMut = useDeleteNcp();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["/api/ncp"] });
  }

  function openCreate() {
    const n = (rows.length + 1).toString().padStart(3, "0");
    setForm({ ...blank, ncpNo: `NCP-2026-${n}` });
    setEditId(null);
    setOpen(true);
  }

  function openEdit(row: typeof rows[0]) {
    setForm({
      ncpNo: row.ncpNo,
      source: row.source,
      productName: row.productName ?? "",
      lotNo: row.lotNo ?? "",
      quantity: row.quantity.toString(),
      defectType: row.defectType ?? "",
      description: row.description ?? "",
      detectedBy: row.detectedBy ?? "",
      location: row.location ?? "",
      status: row.status,
      dispositionDecision: row.dispositionDecision ?? "",
      dispositionNote: row.dispositionNote ?? "",
      approvedBy: row.approvedBy ?? "",
      deliveryBlocked: row.deliveryBlocked,
      relatedComplaintNo: row.relatedComplaintNo ?? "",
      linkedCapa: row.linkedCapa ?? "",
      actionTaken: row.actionTaken ?? "",
      verifiedBy: row.verifiedBy ?? "",
    });
    setEditId(row.id);
    setOpen(true);
  }

  function f(field: keyof Form) {
    return (v: string) => setForm((p) => ({ ...p, [field]: v }));
  }

  async function handleSave() {
    const payload = {
      ncpNo: form.ncpNo,
      source: form.source,
      productName: form.productName || null,
      lotNo: form.lotNo || null,
      quantity: Number(form.quantity),
      defectType: form.defectType || null,
      description: form.description || null,
      detectedBy: form.detectedBy || null,
      location: form.location || null,
      status: form.status,
      dispositionDecision: form.dispositionDecision || null,
      dispositionNote: form.dispositionNote || null,
      approvedBy: form.approvedBy || null,
      deliveryBlocked: form.deliveryBlocked,
      relatedComplaintNo: form.relatedComplaintNo || null,
      linkedCapa: form.linkedCapa || null,
      actionTaken: form.actionTaken || null,
      verifiedBy: form.verifiedBy || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật sản phẩm KPH" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã tạo sản phẩm KPH mới" });
      }
      invalidate();
      setOpen(false);
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
  }

  async function handleRelease(row: typeof rows[0]) {
    try {
      await updateMut.mutateAsync({
        id: row.id,
        data: {
          ncpNo: row.ncpNo,
          source: row.source,
          quantity: row.quantity,
          status: "use_as_is",
          deliveryBlocked: false,
          approvedBy: "Admin",
          dispositionDecision: "Cho phép giao hàng",
        },
      });
      toast({ title: "Đã giải phóng lô hàng" });
      invalidate();
    } catch {
      toast({ title: "Lỗi", variant: "destructive" });
    }
  }

  async function handleDelete() {
    if (!deleteId) return;
    try {
      await deleteMut.mutateAsync({ id: deleteId });
      toast({ title: "Đã xóa" });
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
          <h1 className="text-2xl font-bold">Sản phẩm không phù hợp (NCP)</h1>
          <p className="text-sm text-muted-foreground">Quản lý lô sản phẩm bị giữ lại, xử lý và giải phóng</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Tạo phiếu NCP
        </Button>
      </div>

      <div className="flex gap-3 flex-wrap">
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả trạng thái</SelectItem>
            {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterSource} onValueChange={setFilterSource}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tất cả nguồn" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả nguồn</SelectItem>
            {SOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số NCP</TableHead>
                <TableHead>Nguồn</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Số lô</TableHead>
                <TableHead className="text-right">SL (sp)</TableHead>
                <TableHead>Loại lỗi</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Chặn GH</TableHead>
                <TableHead>Khiếu nại liên quan</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Đang tải...</TableCell></TableRow>
              ) : rows.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center py-8 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              ) : rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-sm">{row.ncpNo}</TableCell>
                  <TableCell className="text-sm">{SOURCE_OPTIONS.find((s) => s.value === row.source)?.label ?? row.source}</TableCell>
                  <TableCell>{row.productName ?? "—"}</TableCell>
                  <TableCell className="font-mono text-sm">{row.lotNo ?? "—"}</TableCell>
                  <TableCell className="text-right font-medium">{row.quantity.toLocaleString()}</TableCell>
                  <TableCell>{row.defectType ?? "—"}</TableCell>
                  <TableCell><StatusBadge status={row.status} /></TableCell>
                  <TableCell>
                    {row.deliveryBlocked ? (
                      <Badge className="bg-red-100 text-red-700 flex items-center gap-1 w-fit">
                        <ShieldAlert className="h-3 w-3" /> Bị chặn
                      </Badge>
                    ) : (
                      <Badge className="bg-green-100 text-green-700">Cho phép</Badge>
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{row.relatedComplaintNo ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {row.deliveryBlocked && (
                        <Button size="sm" variant="ghost" className="text-green-600" title="Giải phóng lô" onClick={() => handleRelease(row)}>
                          <Unlock className="h-4 w-4" />
                        </Button>
                      )}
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

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật phiếu NCP" : "Tạo phiếu NCP mới"}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Số NCP *</Label>
              <Input value={form.ncpNo} onChange={(e) => f("ncpNo")(e.target.value)} />
            </div>
            <div>
              <Label>Nguồn phát sinh</Label>
              <Select value={form.source} onValueChange={f("source")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SOURCE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Tên sản phẩm</Label>
              <Input value={form.productName} onChange={(e) => f("productName")(e.target.value)} />
            </div>
            <div>
              <Label>Số lô</Label>
              <Input value={form.lotNo} onChange={(e) => f("lotNo")(e.target.value)} />
            </div>
            <div>
              <Label>Số lượng (sp)</Label>
              <Input type="number" value={form.quantity} onChange={(e) => f("quantity")(e.target.value)} />
            </div>
            <div>
              <Label>Loại lỗi</Label>
              <Input value={form.defectType} onChange={(e) => f("defectType")(e.target.value)} placeholder="appearance / dimension / function..." />
            </div>
            <div>
              <Label>Phát hiện bởi</Label>
              <Input value={form.detectedBy} onChange={(e) => f("detectedBy")(e.target.value)} />
            </div>
            <div>
              <Label>Vị trí lưu</Label>
              <Input value={form.location} onChange={(e) => f("location")(e.target.value)} placeholder="Khu A / Kho NCP..." />
            </div>
            <div>
              <Label>Trạng thái xử lý</Label>
              <Select value={form.status} onValueChange={f("status")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Chặn giao hàng</Label>
              <Select value={form.deliveryBlocked ? "yes" : "no"} onValueChange={(v) => setForm((p) => ({ ...p, deliveryBlocked: v === "yes" }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="yes">Có (chặn)</SelectItem>
                  <SelectItem value="no">Không (cho phép)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Quyết định xử lý</Label>
              <Input value={form.dispositionDecision} onChange={(e) => f("dispositionDecision")(e.target.value)} />
            </div>
            <div>
              <Label>Người phê duyệt</Label>
              <Input value={form.approvedBy} onChange={(e) => f("approvedBy")(e.target.value)} />
            </div>
            <div>
              <Label>Số khiếu nại liên quan</Label>
              <Input value={form.relatedComplaintNo} onChange={(e) => f("relatedComplaintNo")(e.target.value)} placeholder="CC-2026-..." />
            </div>
            <div>
              <Label>CAPA liên quan</Label>
              <Input value={form.linkedCapa} onChange={(e) => f("linkedCapa")(e.target.value)} placeholder="CAPA-2026-..." />
            </div>
          </div>
          <div>
            <Label>Mô tả lỗi</Label>
            <Textarea value={form.description} onChange={(e) => f("description")(e.target.value)} rows={3} />
          </div>
          <div>
            <Label>Ghi chú xử lý</Label>
            <Textarea value={form.dispositionNote} onChange={(e) => f("dispositionNote")(e.target.value)} rows={2} />
          </div>
          <div>
            <Label>Hành động đã thực hiện</Label>
            <Textarea value={form.actionTaken} onChange={(e) => f("actionTaken")(e.target.value)} rows={2} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave} disabled={createMut.isPending || updateMut.isPending}>
              {editId ? "Lưu thay đổi" : "Tạo phiếu NCP"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xác nhận xóa</DialogTitle></DialogHeader>
          <p>Bạn có chắc muốn xóa phiếu NCP này không?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMut.isPending}>Xóa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
