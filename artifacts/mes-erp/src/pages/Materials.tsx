import React from "react";
import { useListMaterials, useCreateMaterial, useUpdateMaterial, useDeleteMaterial } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { format } from "date-fns";

export function Materials() {
  const { data: materials, isLoading } = useListMaterials();

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Nguyên Liệu</h2>
        <Button><Plus className="mr-2 h-4 w-4" /> Thêm nguyên liệu</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách nguyên liệu</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Tên nguyên liệu</TableHead>
                <TableHead>Đơn vị</TableHead>
                <TableHead>Tồn kho</TableHead>
                <TableHead>Mức reorder</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {materials?.map((mat) => (
                <TableRow key={mat.id}>
                  <TableCell className="font-mono">{mat.code}</TableCell>
                  <TableCell className="font-medium">{mat.name}</TableCell>
                  <TableCell>{mat.unit}</TableCell>
                  <TableCell className={mat.stockQty <= mat.reorderLevel ? "text-destructive font-bold" : ""}>
                    {mat.stockQty}
                  </TableCell>
                  <TableCell>{mat.reorderLevel}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!materials || materials.length === 0) && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}