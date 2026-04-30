import { useState } from "react";
import {
  useListMachines, useCreateMachine, useUpdateMachine, useDeleteMachine,
  getListMachinesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";

type MachineForm = {
  code: string; name: string; tonnage: string; status: string; location: string;
  purchasePrice: string; purchaseDate: string; usefulLifeYears: string;
  depreciationMethod: string; costPerHour: string;
};
const emptyMachine: MachineForm = {
  code: "", name: "", tonnage: "160", status: "idle", location: "",
  purchasePrice: "0", purchaseDate: "", usefulLifeYears: "10",
  depreciationMethod: "straight_line", costPerHour: "0",
};

const STATUS_MAP: Record<string, { label: string; variant: "default"|"secondary"|"destructive"|"outline" }> = {
  running: { label: "Đang chạy", variant: "default" },
  idle: { label: "Chờ", variant: "secondary" },
  stopped: { label: "Dừng", variant: "destructive" },
  maintenance: { label: "Bảo trì", variant: "outline" },
};

function fmt(n: number) { return n.toLocaleString("vi-VN"); }

export function Machines() {
  const qc = useQueryClient();
  const { data: machines, isLoading } = useListMachines();
  const createMut = useCreateMachine();
  const updateMut = useUpdateMachine();
  const deleteMut = useDeleteMachine();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<MachineForm>(emptyMachine);
  const setF = (k: keyof MachineForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditId(null); setForm(emptyMachine); setOpen(true); };
  const openEdit = (m: any) => {
    setEditId(m.id);
    setForm({
      code: m.code, name: m.name, tonnage: String(m.tonnage), status: m.status, location: m.location ?? "",
      purchasePrice: String(m.purchasePrice ?? 0),
      purchaseDate: m.purchaseDate ? new Date(m.purchaseDate).toISOString().slice(0, 10) : "",
      usefulLifeYears: String(m.usefulLifeYears ?? 10),
      depreciationMethod: m.depreciationMethod ?? "straight_line",
      costPerHour: String(m.costPerHour ?? 0),
    });
    setOpen(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.name) return;
    const payload: any = {
      code: form.code, name: form.name, tonnage: Number(form.tonnage), status: form.status,
      location: form.location || null,
      purchasePrice: Number(form.purchasePrice),
      purchaseDate: form.purchaseDate ? new Date(form.purchaseDate).toISOString() : null,
      usefulLifeYears: Number(form.usefulLifeYears),
      depreciationMethod: form.depreciationMethod,
      costPerHour: Number(form.costPerHour),
    };
    if (editId !== null) await updateMut.mutateAsync({ id: editId, data: payload });
    else await createMut.mutateAsync({ data: payload });
    await qc.invalidateQueries({ queryKey: getListMachinesQueryKey() });
    setOpen(false);
  };
  const handleDelete = async (id: number) => {
    if (!confirm("Xóa máy này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMachinesQueryKey() });
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Máy Ép Nhựa</h2>
        <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Thêm máy</Button>
      </div>

      <Card>
        <CardHeader><CardTitle>Danh sách máy ép ({machines?.length ?? 0})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã máy</TableHead>
                <TableHead>Tên máy</TableHead>
                <TableHead>Lực ép (T)</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Giá mua (đ)</TableHead>
                <TableHead>KH / tháng (đ)</TableHead>
                <TableHead>Chi phí/giờ (đ)</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {machines?.map((m) => {
                const s = STATUS_MAP[m.status] ?? { label: m.status, variant: "secondary" as const };
                const pp = Number(m.purchasePrice ?? 0);
                const uly = Number(m.usefulLifeYears ?? 10);
                const monthlyDep = uly > 0 ? pp / uly / 12 : 0;
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono font-medium">{m.code}</TableCell>
                    <TableCell>{m.name}</TableCell>
                    <TableCell>{m.tonnage}T</TableCell>
                    <TableCell><Badge variant={s.variant}>{s.label}</Badge></TableCell>
                    <TableCell className="text-right">{fmt(pp)}</TableCell>
                    <TableCell className="text-right">{fmt(Math.round(monthlyDep))}</TableCell>
                    <TableCell className="text-right">{fmt(Number(m.costPerHour ?? 0))}</TableCell>
                    <TableCell>{m.location ?? "—"}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(m.id)}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!machines || machines.length === 0) && (
                <TableRow><TableCell colSpan={9} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editId ? "Cập nhật máy" : "Thêm máy mới"}</DialogTitle></DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Mã máy</Label><Input value={form.code} onChange={(e) => setF("code", e.target.value)} placeholder="M160-01" /></div>
              <div><Label>Lực ép (Tấn)</Label>
                <Select value={form.tonnage} onValueChange={(v) => setF("tonnage", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="160">160 Tấn</SelectItem>
                    <SelectItem value="260">260 Tấn</SelectItem>
                    <SelectItem value="350">350 Tấn</SelectItem>
                    <SelectItem value="500">500 Tấn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Tên máy</Label><Input value={form.name} onChange={(e) => setF("name", e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="idle">Chờ</SelectItem>
                    <SelectItem value="running">Đang chạy</SelectItem>
                    <SelectItem value="stopped">Dừng</SelectItem>
                    <SelectItem value="maintenance">Bảo trì</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Vị trí</Label><Input value={form.location} onChange={(e) => setF("location", e.target.value)} placeholder="Xưởng A" /></div>
            </div>
            <div className="border-t pt-3">
              <p className="text-sm font-semibold text-muted-foreground mb-2">Thông tin tài chính & khấu hao</p>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>Giá mua (đ)</Label><Input type="number" value={form.purchasePrice} onChange={(e) => setF("purchasePrice", e.target.value)} /></div>
                <div><Label>Ngày mua</Label><Input type="date" value={form.purchaseDate} onChange={(e) => setF("purchaseDate", e.target.value)} /></div>
                <div><Label>Thời gian sử dụng (năm)</Label><Input type="number" min="1" value={form.usefulLifeYears} onChange={(e) => setF("usefulLifeYears", e.target.value)} /></div>
                <div><Label>Phương pháp KH</Label>
                  <Select value={form.depreciationMethod} onValueChange={(v) => setF("depreciationMethod", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="straight_line">Đường thẳng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Chi phí máy/giờ (đ)</Label><Input type="number" value={form.costPerHour} onChange={(e) => setF("costPerHour", e.target.value)} /></div>
              </div>
              {Number(form.purchasePrice) > 0 && Number(form.usefulLifeYears) > 0 && (
                <p className="text-xs text-muted-foreground mt-2">
                  KH hàng tháng: <strong>{fmt(Math.round(Number(form.purchasePrice) / Number(form.usefulLifeYears) / 12))} đ</strong>
                </p>
              )}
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
