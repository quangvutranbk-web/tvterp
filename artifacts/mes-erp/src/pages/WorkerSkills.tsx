import { useState } from "react";
import {
  useListWorkerSkills, useCreateWorkerSkill, useUpdateWorkerSkill, useDeleteWorkerSkill,
  useListTrainingRecords, useCreateTrainingRecord, useUpdateTrainingRecord,
  useListWorkers, useListProducts,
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
import { Plus, Pencil, Trash2, Award, BookOpen, Users, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const EXPERIENCE_LEVELS = ["new", "trained", "independent", "expert"] as const;
const LEVEL_LABELS: Record<string, string> = { new: "Mới", trained: "Đã đào tạo", independent: "Độc lập", expert: "Chuyên gia" };
const LEVEL_COLORS: Record<string, string> = {
  new: "bg-gray-100 text-gray-700",
  trained: "bg-blue-100 text-blue-700",
  independent: "bg-green-100 text-green-700",
  expert: "bg-yellow-100 text-yellow-700",
};

function ExperienceBadge({ level }: { level: string }) {
  return <Badge className={LEVEL_COLORS[level] ?? "bg-muted text-muted-foreground"}>{LEVEL_LABELS[level] ?? level}</Badge>;
}

function TrainingStatusBadge({ status }: { status: string }) {
  if (status === "approved") return <Badge className="bg-green-100 text-green-700">Đã duyệt</Badge>;
  if (status === "rejected") return <Badge className="bg-red-100 text-red-700">Từ chối</Badge>;
  return <Badge className="bg-yellow-100 text-yellow-700">Chờ duyệt</Badge>;
}

type Tab = "skills" | "training";

type SkillForm = { workerId: string; productId: string; moldId: string; machineId: string; experienceLevel: string; totalRuns: string; qcApproved: boolean; note: string; };
const blankSkill: SkillForm = { workerId: "", productId: "", moldId: "", machineId: "", experienceLevel: "new", totalRuns: "0", qcApproved: false, note: "" };

type TrainingForm = { workerId: string; productId: string; moldId: string; machineId: string; trainer: string; qcInspector: string; trainingDate: string; workerSignature: string; qcResult: string; status: string; note: string; };
const blankTraining: TrainingForm = { workerId: "", productId: "", moldId: "", machineId: "", trainer: "", qcInspector: "", trainingDate: "", workerSignature: "", qcResult: "pending", status: "pending", note: "" };

export default function WorkerSkills() {
  const [tab, setTab] = useState<Tab>("skills");
  const { toast } = useToast();

  // Skills state
  const [skillDialog, setSkillDialog] = useState(false);
  const [editSkill, setEditSkill] = useState<any>(null);
  const [skillForm, setSkillForm] = useState<SkillForm>(blankSkill);

  // Training state
  const [trainingDialog, setTrainingDialog] = useState(false);
  const [editTraining, setEditTraining] = useState<any>(null);
  const [trainingForm, setTrainingForm] = useState<TrainingForm>(blankTraining);

  const { data: skills = [], refetch: refetchSkills } = useListWorkerSkills({}, { query: { enabled: true } as any });
  const { data: trainings = [], refetch: refetchTrainings } = useListTrainingRecords({}, { query: { enabled: true } as any });
  const { data: workers = [] } = useListWorkers();
  const { data: products = [] } = useListProducts();

  const createSkill = useCreateWorkerSkill();
  const updateSkill = useUpdateWorkerSkill();
  const deleteSkill = useDeleteWorkerSkill();
  const createTraining = useCreateTrainingRecord();
  const updateTraining = useUpdateTrainingRecord();

  function openSkillAdd() { setEditSkill(null); setSkillForm(blankSkill); setSkillDialog(true); }
  function openSkillEdit(s: any) { setEditSkill(s); setSkillForm({ workerId: String(s.workerId), productId: String(s.productId ?? ""), moldId: String(s.moldId ?? ""), machineId: String(s.machineId ?? ""), experienceLevel: s.experienceLevel, totalRuns: String(s.totalRuns), qcApproved: s.qcApproved, note: s.note ?? "" }); setSkillDialog(true); }

  function openTrainingAdd() { setEditTraining(null); setTrainingForm(blankTraining); setTrainingDialog(true); }
  function openTrainingEdit(t: any) { setEditTraining(t); setTrainingForm({ workerId: String(t.workerId), productId: String(t.productId ?? ""), moldId: String(t.moldId ?? ""), machineId: String(t.machineId ?? ""), trainer: t.trainer ?? "", qcInspector: t.qcInspector ?? "", trainingDate: t.trainingDate ?? "", workerSignature: t.workerSignature ?? "", qcResult: t.qcResult, status: t.status, note: t.note ?? "" }); setTrainingDialog(true); }

  async function saveSkill() {
    const payload = { workerId: Number(skillForm.workerId), productId: skillForm.productId ? Number(skillForm.productId) : null, moldId: skillForm.moldId ? Number(skillForm.moldId) : null, machineId: skillForm.machineId ? Number(skillForm.machineId) : null, experienceLevel: skillForm.experienceLevel, totalRuns: Number(skillForm.totalRuns), qcApproved: skillForm.qcApproved, note: skillForm.note || null };
    try {
      if (editSkill) await updateSkill.mutateAsync({ id: editSkill.id, data: payload });
      else await createSkill.mutateAsync({ data: payload });
      toast({ title: "Đã lưu" }); setSkillDialog(false); refetchSkills();
    } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  async function delSkill(id: number) {
    if (!confirm("Xoá bản ghi này?")) return;
    try { await deleteSkill.mutateAsync({ id }); refetchSkills(); } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  async function saveTraining() {
    const payload = { workerId: Number(trainingForm.workerId), productId: trainingForm.productId ? Number(trainingForm.productId) : null, moldId: trainingForm.moldId ? Number(trainingForm.moldId) : null, machineId: trainingForm.machineId ? Number(trainingForm.machineId) : null, trainer: trainingForm.trainer || null, qcInspector: trainingForm.qcInspector || null, trainingDate: trainingForm.trainingDate || null, workerSignature: trainingForm.workerSignature || null, qcResult: trainingForm.qcResult, status: trainingForm.status, note: trainingForm.note || null };
    try {
      if (editTraining) await updateTraining.mutateAsync({ id: editTraining.id, data: payload });
      else await createTraining.mutateAsync({ data: payload });
      toast({ title: "Đã lưu" }); setTrainingDialog(false); refetchTrainings();
    } catch { toast({ title: "Lỗi", variant: "destructive" }); }
  }

  const expertCount = skills.filter((s) => s.experienceLevel === "expert").length;
  const independentCount = skills.filter((s) => s.experienceLevel === "independent").length;
  const pendingTrainings = trainings.filter((t) => t.status === "pending").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Ma trận kỹ năng công nhân</h1>
        <p className="text-muted-foreground">Quản lý kỹ năng theo sản phẩm/khuôn và xác nhận đào tạo QC</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Users className="h-4 w-4 text-blue-500" /><span className="text-xs text-muted-foreground">Tổng bản ghi kỹ năng</span></div><p className="text-2xl font-bold">{skills.length}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><Award className="h-4 w-4 text-yellow-500" /><span className="text-xs text-muted-foreground">Chuyên gia</span></div><p className="text-2xl font-bold text-yellow-600">{expertCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><CheckCircle className="h-4 w-4 text-green-500" /><span className="text-xs text-muted-foreground">Độc lập</span></div><p className="text-2xl font-bold text-green-600">{independentCount}</p></CardContent></Card>
        <Card><CardContent className="pt-4"><div className="flex items-center gap-2 mb-1"><BookOpen className="h-4 w-4 text-orange-500" /><span className="text-xs text-muted-foreground">Chờ duyệt đào tạo</span></div><p className="text-2xl font-bold text-orange-600">{pendingTrainings}</p></CardContent></Card>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab("skills")} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "skills" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Ma trận kỹ năng</button>
        <button onClick={() => setTab("training")} className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${tab === "training" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Hồ sơ đào tạo</button>
      </div>

      {tab === "skills" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Ma trận kỹ năng theo sản phẩm/khuôn</CardTitle>
            <Button size="sm" onClick={openSkillAdd}><Plus className="h-4 w-4 mr-1" />Thêm bản ghi</Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Công nhân</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Kinh nghiệm</TableHead>
                  <TableHead className="text-right">Số lần chạy</TableHead>
                  <TableHead>Ngày chạy gần nhất</TableHead>
                  <TableHead>QC duyệt</TableHead>
                  <TableHead>Ghi chú</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {skills.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Chưa có dữ liệu ({skills.length})</TableCell></TableRow>
                ) : skills.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.workerName ?? `CN #${s.workerId}`}</TableCell>
                    <TableCell>{s.productName ?? (s.productId ? `SP #${s.productId}` : "—")}</TableCell>
                    <TableCell><ExperienceBadge level={s.experienceLevel} /></TableCell>
                    <TableCell className="text-right">{s.totalRuns}</TableCell>
                    <TableCell>{s.lastRunDate ?? "—"}</TableCell>
                    <TableCell>{s.qcApproved ? <Badge className="bg-green-100 text-green-700">Đã duyệt</Badge> : <Badge variant="outline">Chưa</Badge>}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">{s.note ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="icon" variant="ghost" onClick={() => openSkillEdit(s)}><Pencil className="h-3 w-3" /></Button>
                        <Button size="icon" variant="ghost" onClick={() => delSkill(s.id)}><Trash2 className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {tab === "training" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Hồ sơ đào tạo & Xác nhận QC</CardTitle>
            <Button size="sm" onClick={openTrainingAdd}><Plus className="h-4 w-4 mr-1" />Tạo hồ sơ</Button>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Công nhân</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Người đào tạo</TableHead>
                  <TableHead>QC kiểm tra</TableHead>
                  <TableHead>Ngày đào tạo</TableHead>
                  <TableHead>Kết quả QC</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trainings.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">Chưa có dữ liệu ({trainings.length})</TableCell></TableRow>
                ) : trainings.map((t) => (
                  <TableRow key={t.id} className={t.status === "pending" ? "bg-yellow-50" : ""}>
                    <TableCell className="font-medium">{t.workerName ?? `CN #${t.workerId}`}</TableCell>
                    <TableCell>{t.productName ?? (t.productId ? `SP #${t.productId}` : "—")}</TableCell>
                    <TableCell>{t.trainer ?? "—"}</TableCell>
                    <TableCell>{t.qcInspector ?? "—"}</TableCell>
                    <TableCell>{t.trainingDate ?? "—"}</TableCell>
                    <TableCell>
                      {t.qcResult === "ok" ? <Badge className="bg-green-100 text-green-700">OK</Badge> : t.qcResult === "ng" ? <Badge className="bg-red-100 text-red-700">NG</Badge> : <Badge variant="outline">Chờ</Badge>}
                    </TableCell>
                    <TableCell><TrainingStatusBadge status={t.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button size="icon" variant="ghost" onClick={() => openTrainingEdit(t)}><Pencil className="h-3 w-3" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Skill Dialog */}
      <Dialog open={skillDialog} onOpenChange={setSkillDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editSkill ? "Cập nhật kỹ năng" : "Thêm bản ghi kỹ năng"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-1"><Label>Công nhân *</Label>
              <Select value={skillForm.workerId || "__none__"} onValueChange={(v) => setSkillForm((f) => ({ ...f, workerId: v === "__none__" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="Chọn công nhân" /></SelectTrigger>
                <SelectContent><SelectItem value="__none__">-- Chọn --</SelectItem>{workers.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.fullName}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Sản phẩm</Label>
              <Select value={skillForm.productId || "__none__"} onValueChange={(v) => setSkillForm((f) => ({ ...f, productId: v === "__none__" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent><SelectItem value="__none__">-- Không chọn --</SelectItem>{products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Cấp độ kinh nghiệm</Label>
              <Select value={skillForm.experienceLevel} onValueChange={(v) => setSkillForm((f) => ({ ...f, experienceLevel: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{EXPERIENCE_LEVELS.map((l) => <SelectItem key={l} value={l}>{LEVEL_LABELS[l]}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Số lần chạy</Label><Input type="number" value={skillForm.totalRuns} onChange={(e) => setSkillForm((f) => ({ ...f, totalRuns: e.target.value }))} /></div>
            <div className="flex items-center gap-2"><input type="checkbox" id="qcApproved" checked={skillForm.qcApproved} onChange={(e) => setSkillForm((f) => ({ ...f, qcApproved: e.target.checked }))} /><Label htmlFor="qcApproved">QC đã duyệt</Label></div>
            <div className="space-y-1"><Label>Ghi chú</Label><Textarea value={skillForm.note} onChange={(e) => setSkillForm((f) => ({ ...f, note: e.target.value }))} rows={2} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setSkillDialog(false)}>Huỷ</Button><Button onClick={saveSkill}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Training Dialog */}
      <Dialog open={trainingDialog} onOpenChange={setTrainingDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editTraining ? "Cập nhật hồ sơ đào tạo" : "Tạo hồ sơ đào tạo"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-1"><Label>Công nhân *</Label>
              <Select value={trainingForm.workerId || "__none__"} onValueChange={(v) => setTrainingForm((f) => ({ ...f, workerId: v === "__none__" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="Chọn công nhân" /></SelectTrigger>
                <SelectContent><SelectItem value="__none__">-- Chọn --</SelectItem>{workers.map((w) => <SelectItem key={w.id} value={String(w.id)}>{w.fullName}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="space-y-1"><Label>Sản phẩm</Label>
              <Select value={trainingForm.productId || "__none__"} onValueChange={(v) => setTrainingForm((f) => ({ ...f, productId: v === "__none__" ? "" : v }))}>
                <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                <SelectContent><SelectItem value="__none__">-- Không chọn --</SelectItem>{products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}</SelectContent>
              </Select></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Người đào tạo</Label><Input value={trainingForm.trainer} onChange={(e) => setTrainingForm((f) => ({ ...f, trainer: e.target.value }))} /></div>
              <div className="space-y-1"><Label>QC kiểm tra</Label><Input value={trainingForm.qcInspector} onChange={(e) => setTrainingForm((f) => ({ ...f, qcInspector: e.target.value }))} /></div>
            </div>
            <div className="space-y-1"><Label>Ngày đào tạo</Label><Input type="date" value={trainingForm.trainingDate} onChange={(e) => setTrainingForm((f) => ({ ...f, trainingDate: e.target.value }))} /></div>
            <div className="space-y-1"><Label>Chữ ký công nhân</Label><Input value={trainingForm.workerSignature} onChange={(e) => setTrainingForm((f) => ({ ...f, workerSignature: e.target.value }))} placeholder="Tên ký" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label>Kết quả QC</Label>
                <Select value={trainingForm.qcResult} onValueChange={(v) => setTrainingForm((f) => ({ ...f, qcResult: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="pending">Chờ</SelectItem><SelectItem value="ok">OK</SelectItem><SelectItem value="ng">NG</SelectItem></SelectContent>
                </Select></div>
              <div className="space-y-1"><Label>Trạng thái</Label>
                <Select value={trainingForm.status} onValueChange={(v) => setTrainingForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent><SelectItem value="pending">Chờ duyệt</SelectItem><SelectItem value="approved">Đã duyệt</SelectItem><SelectItem value="rejected">Từ chối</SelectItem></SelectContent>
                </Select></div>
            </div>
            <div className="space-y-1"><Label>Ghi chú</Label><Textarea value={trainingForm.note} onChange={(e) => setTrainingForm((f) => ({ ...f, note: e.target.value }))} rows={2} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setTrainingDialog(false)}>Huỷ</Button><Button onClick={saveTraining}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
