import React from "react";
import { useListMachines, useCreateMachine, useUpdateMachine, useDeleteMachine, getGetMachinesRealtimeQueryKey, getListMachinesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit2, Trash2 } from "lucide-react";

export function Machines() {
  const { data: machines, isLoading } = useListMachines();

  if (isLoading) return <div>Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold tracking-tight">Máy Ép Nhựa</h2>
        <Button><Plus className="mr-2 h-4 w-4" /> Thêm máy</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách máy ép</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã máy</TableHead>
                <TableHead>Tên máy</TableHead>
                <TableHead>Lực ép (Tấn)</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Vị trí</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {machines?.map((machine) => (
                <TableRow key={machine.id}>
                  <TableCell className="font-mono font-medium">{machine.code}</TableCell>
                  <TableCell>{machine.name}</TableCell>
                  <TableCell>{machine.tonnage}</TableCell>
                  <TableCell>
                    <Badge variant={
                      machine.status === 'running' ? 'default' : 
                      machine.status === 'stopped' ? 'destructive' : 'secondary'
                    }>
                      {machine.status === 'running' ? 'Đang chạy' : 
                       machine.status === 'stopped' ? 'Dừng' : 
                       machine.status === 'maintenance' ? 'Bảo trì' : machine.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{machine.location}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary"><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}