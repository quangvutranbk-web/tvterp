import { useState } from "react";
import {
  useListRecyclingRecords,
  useCreateRecyclingRecord,
  useDeleteRecyclingRecord,
  getListRecyclingRecordsQueryKey,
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
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, Recycle, TrendingUp, Package } from "lucide-react";
import { format } from "date-fns";

const SOURCE_LABELS: Record<string, string> = {
  runner: "Kênh rót (Runner)",
  defect: "Phế phẩm",
  edge: "Ba via",
  other: "Khác",
};

export function Recycling() {
  const qc = useQueryClient();
  const { data: records, isLoading } = useListRecyclingRecords();
  const createMut = useCreateRecyclingRecord();
  const deleteMut = useDeleteRecyclingRecord();

  const [open, setOpen] = useState(false);
  const [source, setSource] = useState("runner");
  const [materialCode, setMaterialCode] = useState("");
  const [materialName, setMaterialName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reusable, setReusable] = useState(true);
  const [recycledQty, setRecycledQty] = useState("");
  const [reuseRatio, setReuseRatio] = useState("");
  const [recordDate, setRecordDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [notes, setNotes] = useState("");

  const reset = () => {
    setSource("runner"); setMaterialCode(""); setMaterialName(""); setQuantity("");
    setReusable(true); setRecycledQty(""); setReuseRatio(""); setRecordDate(format(new Date(), "yyyy-MM-dd")); setNotes("");
  };

  const handleSubmit = async () => {
    if (!materialCode || !materialName || !quantity) return;
    await createMut.mutateAsync({
      data: {
        source,
        materialCode,
        materialName,
        quantity: Number(quantity),
        reusable,
        recycledQty: recycledQty ? Number(recycledQty) : 0,
        reuseRatio: reuseRatio ? Number(reuseRatio) : 0,
        recordDate,
        notes: notes || null,
      } as any,
    });
    await qc.invalidateQueries({ queryKey: getListRecyclingRecordsQueryKey() });
    reset();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa bản ghi tái chế này?")) return;
    await deleteMut.mutateAsync({ id });
    await qc.invalidateQueries({ queryKey: getListRecyclingRecordsQueryKey() });
  };

  if (isLoading) return <div>Đang tải...</div>;

  const totalQty = (records ?? []).reduce((s, r) => s + r.quantity, 0);
  const totalRecycled = (records ?? []).reduce((s, r) => s + r.recycledQty, 0);
  const avgRatio = (records ?? []).length > 0
    ? (records ?? []).reduce((s, r) => s + r.reuseRatio, 0) / (records ?? []).length
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Quản lý tái chế nhựa</h2>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Thêm bản ghi</Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl">
            <DialogHeader><DialogTitle>Bản ghi tái chế mới</DialogTitle></DialogHeader>
            <div className="grid gap-4 py-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nguồn phế liệu</Label>
                  <Select value={source} onValueChange={setSource}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="runner">Kênh rót (Runner)</SelectItem>
                      <SelectItem value="defect">Phế phẩm</SelectItem>
                      <SelectItem value="edge">Ba via</SelectItem>
                      <SelectItem value="other">Khác</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Ngày ghi nhận</Label>
                  <Input type="date" value={recordDate} onChange={(e) => setRecordDate(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div><Label>Mã nguyên liệu</Label><Input value={materialCode} onChange={(e) => setMaterialCode(e.target.value)} placeholder="PP-001" /></div>
                <div><Label>Tên nguyên liệu</Label><Input value={materialName} onChange={(e) => setMaterialName(e.target.value)} placeholder="Nhựa PP" /></div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div><Label>Khối lượng (kg)</Label><Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="0" /></div>
                <div><Label>Tái sử dụng (kg)</Label><Input type="number" value={recycledQty} onChange={(e) => setRecycledQty(e.target.value)} placeholder="0" /></div>
                <div><Label>Tỷ lệ tái dùng (%)</Label><Input type="number" value={reuseRatio} onChange={(e) => setReuseRatio(e.target.value)} placeholder="0" /></div>
              </div>
              <div className="flex items-center gap-3">
                <Switch checked={reusable} onCheckedChange={setReusable} id="reusable-sw" />
                <Label htmlFor="reusable-sw">Có thể tái sử dụng</Label>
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
          <div className="flex justify-center mb-1"><Package className="h-5 w-5 text-orange-500" /></div>
          <div className="text-2xl font-bold text-orange-600">{totalQty.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} kg</div>
          <div className="text-sm text-muted-foreground">Tổng phế liệu</div>
        </Card>
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><Recycle className="h-5 w-5 text-green-500" /></div>
          <div className="text-2xl font-bold text-green-600">{totalRecycled.toLocaleString("vi-VN", { maximumFractionDigits: 1 })} kg</div>
          <div className="text-sm text-muted-foreground">Đã tái sử dụng</div>
        </Card>
        <Card className="text-center py-3">
          <div className="flex justify-center mb-1"><TrendingUp className="h-5 w-5 text-blue-500" /></div>
          <div className="text-2xl font-bold text-blue-600">{avgRatio.toFixed(1)}%</div>
          <div className="text-sm text-muted-foreground">Tỷ lệ TB tái dùng</div>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Lịch sử tái chế ({(records ?? []).length} bản ghi)</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Ngày</TableHead>
                <TableHead>Nguồn</TableHead>
                <TableHead>Nguyên liệu</TableHead>
                <TableHead className="text-right">Khối lượng (kg)</TableHead>
                <TableHead className="text-right">Tái dùng (kg)</TableHead>
                <TableHead className="text-right">Tỷ lệ (%)</TableHead>
                <TableHead>Có thể tái dùng</TableHead>
                <TableHead>Ghi chú</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(records ?? []).map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{format(new Date(r.recordDate), "dd/MM/yyyy")}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{SOURCE_LABELS[r.source] ?? r.source}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{r.materialName}</div>
                    <div className="text-xs text-muted-foreground font-mono">{r.materialCode}</div>
                  </TableCell>
                  <TableCell className="text-right font-mono">{Number(r.quantity).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</TableCell>
                  <TableCell className="text-right font-mono text-green-600">{Number(r.recycledQty).toLocaleString("vi-VN", { maximumFractionDigits: 2 })}</TableCell>
                  <TableCell className="text-right font-mono">
                    <span className={Number(r.reuseRatio) >= 50 ? "text-green-600" : "text-orange-500"}>
                      {Number(r.reuseRatio).toFixed(1)}%
                    </span>
                  </TableCell>
                  <TableCell>
                    {r.reusable ? (
                      <Badge variant="outline" className="text-green-600 border-green-300">Có</Badge>
                    ) : (
                      <Badge variant="secondary">Không</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">{r.notes ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(r.id)}><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!records || records.length === 0) && (
                <TableRow><TableCell colSpan={9} className="text-center py-6 text-muted-foreground">Chưa có bản ghi tái chế</TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
