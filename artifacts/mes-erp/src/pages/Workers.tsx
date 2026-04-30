import React, { useState } from "react";
import { useListWorkers, useCreateWorker, useUpdateWorker, useDeleteWorker } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";

export function Workers() {
  const { data: workers, isLoading } = useListWorkers();

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Nhân Sự & Công Nhân</h2>
        <Button><Plus className="mr-2 h-4 w-4" /> Thêm nhân sự</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách nhân sự</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã NV</TableHead>
                <TableHead>Họ tên</TableHead>
                <TableHead>Ca làm việc</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>SĐT</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {workers?.map((worker) => (
                <TableRow key={worker.id}>
                  <TableCell className="font-mono">{worker.code}</TableCell>
                  <TableCell className="font-medium">{worker.fullName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{worker.shift}</Badge>
                  </TableCell>
                  <TableCell>{worker.role}</TableCell>
                  <TableCell>{worker.phone || '—'}</TableCell>
                  <TableCell>
                    <Badge variant={worker.active ? "default" : "secondary"}>
                      {worker.active ? 'Đang làm việc' : 'Đã nghỉ'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8"><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
              {(!workers || workers.length === 0) && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-6 text-muted-foreground">Không có dữ liệu</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}