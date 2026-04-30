import { useState } from "react";
import {
  useListComplaints, useCreateComplaint, useUpdateComplaint, useDeleteComplaint,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Pencil, Trash2, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const SEVERITY_OPTIONS = [
  { value: "low", label: "Thấp" },
  { value: "medium", label: "Trung bình" },
  { value: "high", label: "Cao" },
  { value: "critical", label: "Nghiêm trọng" },
];

const STATUS_OPTIONS = [
  { value: "new", label: "Mới" },
  { value: "investigating", label: "Đang điều tra" },
  { value: "root_cause_found", label: "Đã tìm ra nguyên nhân" },
  { value: "corrective_action", label: "Đang khắc phục" },
  { value: "closed", label: "Đã đóng" },
];

const TYPE_OPTIONS = [
  { value: "appearance", label: "Ngoại quan" },
  { value: "dimension", label: "Kích thước" },
  { value: "function", label: "Chức năng" },
  { value: "quantity", label: "Số lượng" },
  { value: "packaging", label: "Đóng gói" },
  { value: "other", label: "Khác" },
];

function SeverityBadge({ severity }: { severity: string }) {
  const cls =
    severity === "critical" ? "bg-red-100 text-red-800" :
    severity === "high" ? "bg-orange-100 text-orange-700" :
    severity === "medium" ? "bg-yellow-100 text-yellow-700" :
    "bg-green-100 text-green-700";
  const label = SEVERITY_OPTIONS.find((o) => o.value === severity)?.label ?? severity;
  return <Badge className={cls}>{label}</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "closed" ? "bg-green-100 text-green-700" :
    status === "new" ? "bg-gray-100 text-gray-700" :
    status === "corrective_action" ? "bg-blue-100 text-blue-700" :
    "bg-yellow-100 text-yellow-700";
  const label = STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;
  return <Badge className={cls}>{label}</Badge>;
}

type Form = {
  complaintNo: string; customerName: string; customerPO: string;
  productName: string; internalProductCode: string; deliveryNo: string; lotNo: string;
  complaintDate: string; complaintType: string; complaintDescription: string;
  complaintQty: string; severity: string; status: string;
  responsibleDepartment: string; owner: string; dueDate: string;
  d1Team: string; d2Problem: string; d3Containment: string; d4RootCause: string;
  d5CorrectiveAction: string; d6Implement: string; d7Prevent: string; d8Closure: string;
  customerResponse: string;
};

const blank: Form = {
  complaintNo: "", customerName: "", customerPO: "",
  productName: "", internalProductCode: "", deliveryNo: "", lotNo: "",
  complaintDate: "", complaintType: "appearance", complaintDescription: "",
  complaintQty: "", severity: "medium", status: "new",
  responsibleDepartment: "", owner: "", dueDate: "",
  d1Team: "", d2Problem: "", d3Containment: "", d4RootCause: "",
  d5CorrectiveAction: "", d6Implement: "", d7Prevent: "", d8Closure: "",
  customerResponse: "",
};

export default function CustomerComplaints() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("__all__");
  const [filterSeverity, setFilterSeverity] = useState("__all__");
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: rows = [], isLoading } = useListComplaints(
    {
      status: filterStatus !== "__all__" ? filterStatus : undefined,
      severity: filterSeverity !== "__all__" ? filterSeverity : undefined,
    },
    { query: {} as any }
  );

  const createMut = useCreateComplaint();
  const updateMut = useUpdateComplaint();
  const deleteMut = useDeleteComplaint();

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["/api/complaints"] });
  }

  function openCreate() {
    const today = new Date().toISOString().slice(0, 10);
    const n = (rows.length + 1).toString().padStart(3, "0");
    setForm({ ...blank, complaintNo: `CC-2026-${n}`, complaintDate: today });
    setEditId(null);
    setOpen(true);
  }

  function openEdit(row: typeof rows[0]) {
    setForm({
      complaintNo: row.complaintNo,
      customerName: row.customerName ?? "",
      customerPO: row.customerPO ?? "",
      productName: row.productName ?? "",
      internalProductCode: row.internalProductCode ?? "",
      deliveryNo: row.deliveryNo ?? "",
      lotNo: row.lotNo ?? "",
      complaintDate: row.complaintDate ?? "",
      complaintType: row.complaintType ?? "appearance",
      complaintDescription: row.complaintDescription ?? "",
      complaintQty: row.complaintQty?.toString() ?? "",
      severity: row.severity,
      status: row.status,
      responsibleDepartment: row.responsibleDepartment ?? "",
      owner: row.owner ?? "",
      dueDate: row.dueDate ?? "",
      d1Team: row.d1Team ?? "",
      d2Problem: row.d2Problem ?? "",
      d3Containment: row.d3Containment ?? "",
      d4RootCause: row.d4RootCause ?? "",
      d5CorrectiveAction: row.d5CorrectiveAction ?? "",
      d6Implement: row.d6Implement ?? "",
      d7Prevent: row.d7Prevent ?? "",
      d8Closure: row.d8Closure ?? "",
      customerResponse: row.customerResponse ?? "",
    });
    setEditId(row.id);
    setOpen(true);
  }

  function f(field: keyof Form) {
    return (v: string) => setForm((p) => ({ ...p, [field]: v }));
  }

  async function handleSave() {
    const payload = {
      complaintNo: form.complaintNo,
      customerName: form.customerName || null,
      customerPO: form.customerPO || null,
      productName: form.productName || null,
      internalProductCode: form.internalProductCode || null,
      deliveryNo: form.deliveryNo || null,
      lotNo: form.lotNo || null,
      complaintDate: form.complaintDate || null,
      complaintType: form.complaintType || null,
      complaintDescription: form.complaintDescription || null,
      complaintQty: form.complaintQty ? Number(form.complaintQty) : null,
      severity: form.severity,
      status: form.status,
      responsibleDepartment: form.responsibleDepartment || null,
      owner: form.owner || null,
      dueDate: form.dueDate || null,
      d1Team: form.d1Team || null,
      d2Problem: form.d2Problem || null,
      d3Containment: form.d3Containment || null,
      d4RootCause: form.d4RootCause || null,
      d5CorrectiveAction: form.d5CorrectiveAction || null,
      d6Implement: form.d6Implement || null,
      d7Prevent: form.d7Prevent || null,
      d8Closure: form.d8Closure || null,
      customerResponse: form.customerResponse || null,
    };
    try {
      if (editId) {
        await updateMut.mutateAsync({ id: editId, data: payload });
        toast({ title: "Đã cập nhật khiếu nại" });
      } else {
        await createMut.mutateAsync({ data: payload });
        toast({ title: "Đã tạo khiếu nại mới" });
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
      toast({ title: "Đã xóa khiếu nại" });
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
          <h1 className="text-2xl font-bold">Khiếu nại khách hàng</h1>
          <p className="text-sm text-muted-foreground">Quản lý và theo dõi khiếu nại theo quy trình 8D</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" /> Tạo khiếu nại
        </Button>
      </div>

      {/* Filters */}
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
        <Select value={filterSeverity} onValueChange={setFilterSeverity}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Tất cả mức độ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__all__">Tất cả mức độ</SelectItem>
            {SEVERITY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Số khiếu nại</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Sản phẩm</TableHead>
                <TableHead>Loại</TableHead>
                <TableHead>Mức độ</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Người phụ trách</TableHead>
                <TableHead>Hạn xử lý</TableHead>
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
                  <TableCell className="font-mono text-sm">{row.complaintNo}</TableCell>
                  <TableCell>{row.customerName ?? "—"}</TableCell>
                  <TableCell>{row.productName ?? "—"}</TableCell>
                  <TableCell className="text-sm">{TYPE_OPTIONS.find((t) => t.value === row.complaintType)?.label ?? row.complaintType ?? "—"}</TableCell>
                  <TableCell><SeverityBadge severity={row.severity} /></TableCell>
                  <TableCell><StatusBadge status={row.status} /></TableCell>
                  <TableCell>{row.owner ?? "—"}</TableCell>
                  <TableCell className={row.dueDate && row.dueDate < new Date().toISOString().slice(0, 10) && row.status !== "closed" ? "text-red-600 font-medium" : ""}>
                    {row.dueDate ?? "—"}
                  </TableCell>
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

      {/* Create/Edit Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? "Cập nhật khiếu nại" : "Tạo khiếu nại mới"}</DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="basic">
            <TabsList className="mb-4">
              <TabsTrigger value="basic">Thông tin chung</TabsTrigger>
              <TabsTrigger value="8d">Phân tích 8D</TabsTrigger>
            </TabsList>

            <TabsContent value="basic" className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Số khiếu nại *</Label>
                  <Input value={form.complaintNo} onChange={(e) => f("complaintNo")(e.target.value)} />
                </div>
                <div>
                  <Label>Ngày khiếu nại</Label>
                  <Input type="date" value={form.complaintDate} onChange={(e) => f("complaintDate")(e.target.value)} />
                </div>
                <div>
                  <Label>Tên khách hàng</Label>
                  <Input value={form.customerName} onChange={(e) => f("customerName")(e.target.value)} />
                </div>
                <div>
                  <Label>Số PO khách hàng</Label>
                  <Input value={form.customerPO} onChange={(e) => f("customerPO")(e.target.value)} />
                </div>
                <div>
                  <Label>Tên sản phẩm</Label>
                  <Input value={form.productName} onChange={(e) => f("productName")(e.target.value)} />
                </div>
                <div>
                  <Label>Mã nội bộ</Label>
                  <Input value={form.internalProductCode} onChange={(e) => f("internalProductCode")(e.target.value)} />
                </div>
                <div>
                  <Label>Phiếu giao hàng</Label>
                  <Input value={form.deliveryNo} onChange={(e) => f("deliveryNo")(e.target.value)} />
                </div>
                <div>
                  <Label>Số lô</Label>
                  <Input value={form.lotNo} onChange={(e) => f("lotNo")(e.target.value)} />
                </div>
                <div>
                  <Label>Loại khiếu nại</Label>
                  <Select value={form.complaintType} onValueChange={f("complaintType")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {TYPE_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Số lượng khiếu nại (sp)</Label>
                  <Input type="number" value={form.complaintQty} onChange={(e) => f("complaintQty")(e.target.value)} />
                </div>
                <div>
                  <Label>Mức độ *</Label>
                  <Select value={form.severity} onValueChange={f("severity")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SEVERITY_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Trạng thái *</Label>
                  <Select value={form.status} onValueChange={f("status")}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Bộ phận phụ trách</Label>
                  <Input value={form.responsibleDepartment} onChange={(e) => f("responsibleDepartment")(e.target.value)} />
                </div>
                <div>
                  <Label>Người phụ trách</Label>
                  <Input value={form.owner} onChange={(e) => f("owner")(e.target.value)} />
                </div>
                <div>
                  <Label>Hạn xử lý</Label>
                  <Input type="date" value={form.dueDate} onChange={(e) => f("dueDate")(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Mô tả khiếu nại</Label>
                <Textarea value={form.complaintDescription} onChange={(e) => f("complaintDescription")(e.target.value)} rows={3} />
              </div>
              <div>
                <Label>Phản hồi khách hàng</Label>
                <Textarea value={form.customerResponse} onChange={(e) => f("customerResponse")(e.target.value)} rows={2} />
              </div>
            </TabsContent>

            <TabsContent value="8d" className="space-y-4">
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <AlertTriangle className="h-4 w-4" /> Điền đầy đủ 8 bước để đóng khiếu nại
              </p>
              {[
                { key: "d1Team" as keyof Form, label: "D1 – Nhóm giải quyết vấn đề" },
                { key: "d2Problem" as keyof Form, label: "D2 – Mô tả vấn đề" },
                { key: "d3Containment" as keyof Form, label: "D3 – Biện pháp khắc phục tạm thời" },
                { key: "d4RootCause" as keyof Form, label: "D4 – Phân tích nguyên nhân gốc rễ" },
                { key: "d5CorrectiveAction" as keyof Form, label: "D5 – Hành động khắc phục" },
                { key: "d6Implement" as keyof Form, label: "D6 – Thực hiện & xác nhận" },
                { key: "d7Prevent" as keyof Form, label: "D7 – Phòng ngừa tái phát" },
                { key: "d8Closure" as keyof Form, label: "D8 – Đóng hồ sơ & ghi nhận" },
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
              {editId ? "Lưu thay đổi" : "Tạo khiếu nại"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xác nhận xóa</DialogTitle></DialogHeader>
          <p>Bạn có chắc muốn xóa khiếu nại này không?</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Hủy</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteMut.isPending}>Xóa</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
