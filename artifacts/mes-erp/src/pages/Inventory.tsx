import { useState } from "react";
import {
  useListRawInventory,
  useListFinishedInventory,
  useAdjustInventory,
  getListRawInventoryQueryKey,
  getListFinishedInventoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, AlertTriangle, Download } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export function Inventory() {
  const qc = useQueryClient();
  const { data: raw } = useListRawInventory();
  const { data: finished } = useListFinishedInventory();
  const adjust = useAdjustInventory();

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"material" | "product">("material");
  const [targetId, setTargetId] = useState<number | null>(null);
  const [delta, setDelta] = useState("");
  const [note, setNote] = useState("");

  const openAdjust = (k: "material" | "product", id: number) => {
    setKind(k); setTargetId(id); setDelta(""); setNote(""); setOpen(true);
  };

  const handleAdjust = async () => {
    if (!targetId || !delta) return;
    await adjust.mutateAsync({
      data: { kind, targetId, deltaQty: Number(delta), note: note || null } as any,
    });
    await qc.invalidateQueries({ queryKey: getListRawInventoryQueryKey() });
    await qc.invalidateQueries({ queryKey: getListFinishedInventoryQueryKey() });
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold tracking-tight">Quản lý kho</h2>
        <Button variant="outline" onClick={() => { window.location.href = `${BASE}/api/inventory/export`; }}>
          <Download className="mr-2 h-4 w-4" /> Xuất Excel
        </Button>
      </div>
      <Tabs defaultValue="raw">
        <TabsList>
          <TabsTrigger value="raw">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="finished">Thành phẩm</TabsTrigger>
        </TabsList>
        <TabsContent value="raw">
          <Card>
            <CardHeader><CardTitle>Tồn kho nguyên liệu</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã</TableHead>
                    <TableHead>Tên</TableHead>
                    <TableHead>Đơn vị</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                    <TableHead className="text-right">Mức an toàn</TableHead>
                    <TableHead className="text-right">Giá trị</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {raw?.map((r: any) => {
                    const low = r.stockQty <= r.reorderLevel;
                    return (
                      <TableRow key={r.materialId}>
                        <TableCell className="font-mono">{r.materialCode}</TableCell>
                        <TableCell>{r.materialName}</TableCell>
                        <TableCell>{r.unit}</TableCell>
                        <TableCell className={`text-right ${low ? "text-destructive font-bold" : ""}`}>{r.stockQty}{low && <AlertTriangle className="h-3 w-3 inline ml-1" />}</TableCell>
                        <TableCell className="text-right">{r.reorderLevel}</TableCell>
                        <TableCell className="text-right font-mono">{Number(r.valueTotal).toLocaleString("vi-VN")} ₫</TableCell>
                        <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => openAdjust("material", r.materialId)}>Điều chỉnh</Button></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="finished">
          <Card>
            <CardHeader><CardTitle>Tồn kho thành phẩm</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Tên sản phẩm</TableHead>
                    <TableHead>Đơn vị</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                    <TableHead className="text-right">Giá trị</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {finished?.map((f: any) => (
                    <TableRow key={f.productId}>
                      <TableCell className="font-mono">{f.productSku}</TableCell>
                      <TableCell>{f.productName}</TableCell>
                      <TableCell>{f.unit}</TableCell>
                      <TableCell className="text-right">{f.stockQty}</TableCell>
                      <TableCell className="text-right font-mono">{Number(f.valueTotal).toLocaleString("vi-VN")} ₫</TableCell>
                      <TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => openAdjust("product", f.productId)}>Điều chỉnh</Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Điều chỉnh tồn kho</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-2">
            <div><Label>Số lượng thay đổi (+/−)</Label><Input type="number" value={delta} onChange={(e) => setDelta(e.target.value)} placeholder="VD: +100 hoặc -50" /></div>
            <div><Label>Ghi chú</Label><Input value={note} onChange={(e) => setNote(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleAdjust} disabled={adjust.isPending}>Xác nhận</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
