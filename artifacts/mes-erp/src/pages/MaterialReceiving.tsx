import { useState } from "react";
import {
  useListMaterialReceivings,
  useListMaterials,
  useCreateMaterialReceiving,
  useDeleteMaterialReceiving,
  getListMaterialReceivingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, PackageCheck } from "lucide-react";
import { format } from "date-fns";

const SOURCE_LABELS: Record<string, string> = {
  purchase: "Mua vào",
  customer: "Khách hàng cấp",
  transfer: "Chuyển kho",
  return: "Trả hàng",
};

export function MaterialReceiving() {
  const qc = useQueryClient();
  const { data: receivings, isLoading } = useListMaterialReceivings();
  const { data: materials } = useListMaterials();
  const createMut = useCreateMaterialReceiving();
  const deleteMut = useDeleteMaterialReceiving();

  const [open, setOpen] = useState(false);
  const [materialId, setMaterialId] = useState<string>("");
  const [qtyReceived, setQtyReceived] = useState("");
  const [source, setSource] = useState("purchase");
  const [lot, setLot] = useState("");
  const [receivedDate, setReceivedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");

  const selectedMaterial = materials?.find((m) => String(m.id) === materialId);

  const reset = () => {
    setMaterialId(""); setQtyReceived(""); setSource("purchase"); setLot("");
    setReceivedDate(format(new Date(), "yyyy-MM-dd")); setNotes("");
  };

  const handleSubmit = async () => {
    if (!materialId || !qtyReceived) return;
    await createMut.mutateAsync({
      data: {
        materialId: Number(materialId),
        materialCode: selectedMaterial?.code ?? "",
        qtyReceived: Number(qtyReceived),
        source,
        lot: lot || null,
        receivedDate,
        notes: notes || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListMaterialReceivingsQueryKey() });
    reset();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa phiếu nhập này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListMaterialReceivingsQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  const totalThisMonth = (receivings ?? [])
    .filter((r) => {
      const d = new Date(r.receivedDate);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((s, r) => s + r.qtyReceived, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Nhập nguyên liệu</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Tạo phiếu nhập</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>Phiếu nhập nguyên liệu</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-2">
              <div>
                <Label>Nguyên liệu</Label>
                <Select value={materialId} onValueChange={setMaterialId}>
                  <SelectTrigger><SelectValue placeholder="Chọn nguyên liệu" /></SelectTrigger>
                  <SelectContent>
                    {materials?.map((m) => (
                      <SelectItem key={m.id} value={String(m.id)}>{m.code} — {m.name} (tồn: {Number(m.stockQty).toLocaleString()})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nguồn nhập</Label>
                  <Select value={source} onValueChange={setSource}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="purchase">Mua vào</SelectItem>
                      <SelectItem value="customer">Khách hàng cấp</SelectItem>
                      <SelectItem value="transfer">Chuyển kho</SelectItem>
                      <SelectItem value="return">Trả hàng</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Ngày nhập</Label>
                  <Input type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Số lượng nhập</Label><Input type="number" value={qtyReceived} onChange={(e) => setQtyReceived(e.target.value)} placeholder="0" /></div>
                <div><Label>Số lô (LOT)</Label><Input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="LOT-001" /></div>
              </div>
              <div><Label>Ghi chú</Label><Input value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { reset(); setOpen(false); }}>Hủy</Button>
              <Button onClick={handleSubmit} disabled={createMut.isPending}>Lưu</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><PackageCheck className="h-5 w-5 text-blue-500" /></div>
          <div className="text-2xl font-bold text-blue-600">{(receivings ?? []).length}</div>
          <div className="text-sm text-muted-foreground">Tổng phiếu nhập</div>
        </Card>
        <Card className="text-center py-3">
          <div className="text-2xl font-bold">{totalThisMonth.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}</div>
          <div className="text-sm text-muted-foreground">SL nhập tháng này</div>
        </Card>
        <Card className="text-center py-3">
          <div className="text-2xl font-bold">{new Set((receivings ?? []).map((r) => r.materialCode)).size}</div>
          <div className="text-sm text-muted-foreground">Loại NL đã nhập</div>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Lịch sử nhập nguyên liệu</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày nhập</TableHead>
                <TableHead>Nguyên liệu</TableHead>
                <TableHead>Nguồn</TableHead>
                <TableHead>Số lô</TableHead>
                <TableHead className="text-right">Số lượng</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(receivings ?? []).map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{format(new Date(r.receivedDate), "dd/MM/yyyy")}</TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{materials?.find((m) => m.id === r.materialId)?.name ?? r.materialCode}</div>
                    <div className="text-xs text-muted-foreground font-mono">{r.materialCode}</div>
                  </TableCell>
                  <TableCell><Badge variant="outline">{SOURCE_LABELS[r.source] ?? r.source}</Badge></TableCell>
                  <TableCell className="font-mono text-sm">{r.lot ?? "—"}</TableCell>
                  <TableCell className="text-right font-mono font-bold">{Number(r.qtyReceived).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.notes ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!receivings || receivings.length === 0) && (
                <TableRow><TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Chưa có phiếu nhập nguyên liệu</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
