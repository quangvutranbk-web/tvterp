import { useState } from "react";
import {
  useListCountermeasures, useCreateCountermeasure, useUpdateCountermeasure, useDeleteCountermeasure,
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
import { Plus, Pencil, Trash2, BookOpen, Star, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const NG_TYPES = [
  { value: "flash", label: "Bavia (Flash)" },
  { value: "sink_mark", label: "Lõm bề mặt (Sink Mark)" },
  { value: "short_shot", label: "Thiếu nhựa (Short Shot)" },
  { value: "warping", label: "Cong vênh (Warping)" },
  { value: "color_deviation", label: "Lệch màu" },
  { value: "dimension_deviation", label: "Lệch kích thước" },
  { value: "weight_deviation", label: "Lệch trọng lượng" },
  { value: "bubble", label: "Bọt khí (Bubble)" },
  { value: "contamination", label: "Tạp chất" },
  { value: "other", label: "Khác" },
];

function EffectBadge({ usageCount, successCount }: { usageCount: number; successCount: number }) {
  if (usageCount === 0) return <Badge variant="outline">Chưa dùng</Badge>;
  const rate = Math.round((successCount / usageCount) * 100);
  if (rate >= 80) return <Badge className="bg-green-100 text-green-700">Hiệu quả cao ({rate}%)</Badge>;
  if (rate >= 50) return <Badge className="bg-yellow-100 text-yellow-700">Trung bình ({rate}%)</Badge>;
  return <Badge className="bg-red-100 text-red-700">Thấp ({rate}%)</Badge>;
}

type CForm = {
  ngType: string; problem: string; rootCause: string;
  temporaryAction: string; permanentAction: string;
  recommendedMachineSetting: string; relatedMaterial: string;
  effectivenessResult: string; status: string;
};
const blank: CForm = {
  ngType: "flash", problem: "", rootCause: "",
  temporaryAction: "", permanentAction: "",
  recommendedMachineSetting: "", relatedMaterial: "",
  effectivenessResult: "", status: "active",
};

export default function Countermeasures() {
  const [ngTypeFilter, setNgTypeFilter] = useState("__all__");
  const [dialog, setDialog] = useState(false);
  const [editRec, setEditRec] = useState<any>(null);
  const [form, setForm] = useState<CForm>(blank);
  const { toast } = useToast();

  const { data: items = [], refetch } = useListCountermeasures(
    { ngType: ngTypeFilter !== "__all__" ? ngTypeFilter : undefined },
    { query: { enabled: true } as any }
  );

  const createM = useCreateCountermeasure();
  const updateM = useUpdateCountermeasure();
  const deleteM = useDeleteCountermeasure();

  function openAdd() { setEditRec(null); setForm(blank); setDialog(true); }
  function openEdit(r: any) {
    setEditRec(r);
    setForm({
      ngType: r.ngType, problem: r.problem ?? "",
      rootCause: r.rootCause ?? "", temporaryAction: r.temporaryAction ?? "",
      permanentAction: r.permanentAction ?? "",
      recommendedMachineSetting: r.recommendedMachineSetting ?? "",
      relatedMaterial: r.relatedMaterial ?? "",
      effectivenessResult: r.effectivenessResult ?? "",
      status: r.status ?? "active",
    });
    setDialog(true);
  }

  async function save() {
    const payload = {
      ngType: form.ngType, problem: form.problem,
      rootCause: form.rootCause || null,
      temporaryAction: form.temporaryAction || null,
      permanentAction: form.permanentAction || null,
      recommendedMachineSetting: form.recommendedMachineSetting || null,
      relatedMaterial: form.relatedMaterial || null,
      effectivenessResult: form.effectivenessResult || null,
      status: form.status,
    };
    try {
      if (editRec) await updateM.mutateAsync({ id: editRec.id, data: payload });
      else await createM.mutateAsync({ data: payload });
      toast({ title: "Đã lưu" }); setDialog(false); refetch();
    } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  async function del(id: number) {
    if (!confirm("Xoá biện pháp này?")) return;
    try { await deleteM.mutateAsync({ id }); refetch(); } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  const verifiedCount = items.filter((i) => i.status === "verified").length;
  const totalUsage = items.reduce((s, i) => s + (i.usageCount ?? 0), 0);
  const highEffectCount = items.filter((i) => i.usageCount > 0 && (i.successCount / i.usageCount) >= 0.8).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Cơ sở dữ liệu biện pháp khắc phục</h1>
        <p className="text-muted-foreground">Lưu trữ và tái sử dụng kiến thức xử lý NG. Gợi ý biện pháp khi phát sinh NG mới.</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><BookOpen className="h-4 w-4 text-blue-500" /><span className="text-xs text-muted-foreground">Tổng biện pháp</span></div><p className="text-2xl font-bold">{items.length}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Star className="h-4 w-4 text-yellow-500" /><span className="text-xs text-muted-foreground">Đã xác minh</span></div><p className="text-2xl font-bold text-yellow-600">{verifiedCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><TrendingUp className="h-4 w-4 text-green-500" /><span className="text-xs text-muted-foreground">Hiệu quả cao</span></div><p className="text-2xl font-bold text-green-600">{highEffectCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><span className="text-blue-500 font-bold">↑</span><span className="text-xs text-muted-foreground">Tổng lần dùng</span></div><p className="text-2xl font-bold">{totalUsage}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between flex-wrap gap-2">
          <div className="flex gap-2 items-center">
            <CardTitle className="text-base">Danh sách biện pháp</CardTitle>
            <Select value={ngTypeFilter} onValueChange={setNgTypeFilter}>
              <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Tất cả loại NG</SelectItem>
                {NG_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button size="sm" onClick={openAdd}><Plus className="h-4 w-4 mr-1" />Thêm biện pháp</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Loại NG</TableHead>
                <TableHead>Vấn đề</TableHead>
                <TableHead>Biện pháp tạm thời</TableHead>
                <TableHead>Biện pháp lâu dài</TableHead>
                <TableHead>Thông số máy GX</TableHead>
                <TableHead className="text-right">Dùng</TableHead>
                <TableHead className="text-right">Thành công</TableHead>
                <TableHead>Hiệu quả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Chưa có dữ liệu</TableCell></TableRow>
              ) : items.map((r) => (
                <TableRow key={r.id}>
                  <TableCell><Badge variant="outline" className="text-xs">{NG_TYPES.find((t) => t.value === r.ngType)?.label ?? r.ngType}</Badge></TableCell>
                  <TableCell className="font-medium max-w-32 truncate" title={r.problem}>{r.problem}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-32 truncate" title={r.temporaryAction ?? ""}>{r.temporaryAction ?? "—"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-32 truncate" title={r.permanentAction ?? ""}>{r.permanentAction ?? "—"}</TableCell>
                  <TableCell className="text-sm max-w-28 truncate" title={r.recommendedMachineSetting ?? ""}>{r.recommendedMachineSetting ?? "—"}</TableCell>
                  <TableCell className="text-right">{r.usageCount}</TableCell>
                  <TableCell className="text-right">{r.successCount}</TableCell>
                  <TableCell><EffectBadge usageCount={r.usageCount} successCount={r.successCount} /></TableCell>
                  <TableCell>
                    {r.status === "verified" ? <Badge className="bg-green-100 text-green-700">Đã xác minh</Badge> : r.status === "deprecated" ? <Badge variant="outline">Hết dùng</Badge> : <Badge className="bg-blue-100 text-blue-700">Đang dùng</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(r)}><Pencil className="h-3 w-3" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => del(r.id)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editRec ? "Cập nhật biện pháp" : "Thêm biện pháp khắc phục"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2 max-h-[60vh] overflow-y-auto pr-2">
            <div className="space-y-1"><Label>Loại NG áp dụng *</Label>
              <Select value={form.ngType} onValueChange={(v) => setForm((f) => ({ ...f, ngType: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{NG_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Mô tả vấn đề *</Label><Input value={form.problem} onChange={(e) => setForm((f) => ({ ...f, problem: e.target.value }))} placeholder="VD: Bavia xuất hiện ở cạnh sản phẩm" /></div>
            <div className="space-y-1"><Label>Nguyên nhân gốc rễ</Label><Textarea value={form.rootCause} onChange={(e) => setForm((f) => ({ ...f, rootCause: e.target.value }))} rows={2} /></div>
            <div className="space-y-1"><Label>Biện pháp tạm thời</Label><Textarea value={form.temporaryAction} onChange={(e) => setForm((f) => ({ ...f, temporaryAction: e.target.value }))} rows={2} placeholder="Hành động ngay lập tức..." /></div>
            <div className="space-y-1"><Label>Biện pháp lâu dài</Label><Textarea value={form.permanentAction} onChange={(e) => setForm((f) => ({ ...f, permanentAction: e.target.value }))} rows={2} placeholder="Hành động ngăn chặn tái diễn..." /></div>
            <div className="space-y-1"><Label>Thông số máy gợi ý</Label><Input value={form.recommendedMachineSetting} onChange={(e) => setForm((f) => ({ ...f, recommendedMachineSetting: e.target.value }))} placeholder="VD: Giảm áp suất phun 10bar" /></div>
            <div className="space-y-1"><Label>Nguyên liệu liên quan</Label><Input value={form.relatedMaterial} onChange={(e) => setForm((f) => ({ ...f, relatedMaterial: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Kết quả hiệu quả thực tế</Label><Textarea value={form.effectivenessResult} onChange={(e) => setForm((f) => ({ ...f, effectivenessResult: e.target.value }))} rows={2} /></div>
            <div className="space-y-1"><Label>Trạng thái</Label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Đang dùng</SelectItem><SelectItem value="verified">Đã xác minh</SelectItem><SelectItem value="deprecated">Hết dùng</SelectItem></SelectContent>
              </Select></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialog(false)}>Huỷ</Button><Button onClick={save}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
