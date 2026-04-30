import React from "react";
import { useListMolds, useCreateMold, useUpdateMold, useDeleteMold } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, Edit2, Trash2 } from "lucide-react";

export function Molds() {
  const { data: molds, isLoading } = useListMolds();

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Quản Lý Khuôn</h2>
        <Button><Plus className="mr-2 h-4 w-4" /> Thêm khuôn mới</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách khuôn</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã khuôn</TableHead>
                <TableHead>Tên khuôn</TableHead>
                <TableHead>Số Cavity</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="w-[30%]">Tuổi thọ (Shots)</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {molds?.map((mold) => {
                const percent = (mold.shotsCount / mold.maxShots) * 100;
                const isCritical = percent > 90;
                return (
                  <TableRow key={mold.id}>
                    <TableCell className="font-mono">{mold.code}</TableCell>
                    <TableCell className="font-medium">{mold.name}</TableCell>
                    <TableCell>{mold.cavities}</TableCell>
                    <TableCell>
                      <Badge variant={
                        mold.status === 'active' ? 'default' : 
                        mold.status === 'maintenance' ? 'destructive' : 'secondary'
                      }>
                        {mold.status === 'active' ? 'Hoạt động' : 
                         mold.status === 'maintenance' ? 'Bảo trì' : mold.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={percent} className={`h-2 ${isCritical ? '[&>div]:bg-destructive' : '[&>div]:bg-primary'}`} />
                        <span className="text-xs font-mono w-24 text-right">
                          {mold.shotsCount.toLocaleString('vi-VN')} / {mold.maxShots.toLocaleString('vi-VN')}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {(!molds || molds.length === 0) && (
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