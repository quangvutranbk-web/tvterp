import { useState } from "react";
import {
  useListRoles, useCreateRole, useUpdateRole, useDeleteRole,
  useGetRolePermissions, useUpsertRolePermissions,
  getListRolesQueryKey, getGetRolePermissionsQueryKey,
} from "@workspace/api-client-react";
import type { RoleRow, RolePermissionInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ShieldCheck, Plus, Pencil, Trash2 } from "lucide-react";

const MODULES = [
  { key: "dashboard", label: "Bảng điều khiển" },
  { key: "customerOrders", label: "Đơn hàng" },
  { key: "production", label: "Sản xuất" },
  { key: "inventory", label: "Kho" },
  { key: "purchasing", label: "Mua hàng" },
  { key: "quality", label: "Chất lượng" },
  { key: "maintenance", label: "Bảo dưỡng" },
  { key: "delivery", label: "Giao hàng" },
  { key: "finance", label: "Tài chính" },
  { key: "hr", label: "Nhân sự" },
  { key: "reports", label: "Báo cáo" },
  { key: "isoForms", label: "Biểu mẫu ISO" },
  { key: "labelPrinting", label: "In nhãn" },
  { key: "system", label: "Hệ thống" },
];

type PermKey = "canView" | "canCreate" | "canEdit" | "canDelete" | "canApprove" | "canExport" | "canPrint" | "canScanQr";

const PERMS: { key: PermKey; label: string }[] = [
  { key: "canView", label: "Xem" },
  { key: "canCreate", label: "Tạo" },
  { key: "canEdit", label: "Sửa" },
  { key: "canDelete", label: "Xóa" },
  { key: "canApprove", label: "Duyệt" },
  { key: "canExport", label: "Xuất" },
  { key: "canPrint", label: "In" },
  { key: "canScanQr", label: "QR" },
];

type PermMatrix = { [modKey: string]: { [pKey: string]: boolean } };

function buildDefaultMatrix(): PermMatrix {
  const m: PermMatrix = {};
  for (const mod of MODULES) {
    m[mod.key] = {};
    for (const perm of PERMS) m[mod.key][perm.key] = false;
  }
  return m;
}

export function RolePermissions() {
  const qc = useQueryClient();
  const { data: roles = [], isLoading } = useListRoles();
  const createMut = useCreateRole();
  const updateMut = useUpdateRole();
  const deleteMut = useDeleteRole();
  const upsertPermMut = useUpsertRolePermissions();

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [matrix, setMatrix] = useState<PermMatrix>(buildDefaultMatrix());
  const [roleOpen, setRoleOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRow | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDesc, setRoleDesc] = useState("");

  const { data: perms = [] } = useGetRolePermissions(
    selectedRoleId ?? 0,
    { query: { enabled: !!selectedRoleId } as any },
  );

  const loadPermsForRole = (roleId: number) => {
    setSelectedRoleId(roleId);
    const cached = qc.getQueryData<typeof perms>(getGetRolePermissionsQueryKey(roleId));
    const m = buildDefaultMatrix();
    if (cached) {
      for (const p of cached) {
        if (m[p.moduleName]) {
          for (const perm of PERMS) {
            m[p.moduleName][perm.key] = Boolean((p as unknown as Record<string, unknown>)[perm.key]);
          }
        }
      }
    }
    setMatrix(m);
  };

  const handlePermsFetched = () => {
    if (!selectedRoleId) return;
    const cached = qc.getQueryData<typeof perms>(getGetRolePermissionsQueryKey(selectedRoleId));
    if (!cached) return;
    const m = buildDefaultMatrix();
    for (const p of cached) {
      if (m[p.moduleName]) {
        for (const perm of PERMS) {
          m[p.moduleName][perm.key] = Boolean((p as unknown as Record<string, unknown>)[perm.key]);
        }
      }
    }
    setMatrix(m);
  };

  const refreshMatrix = () => {
    if (!selectedRoleId) return;
    const cached = qc.getQueryData<typeof perms>(getGetRolePermissionsQueryKey(selectedRoleId));
    if (!cached) return;
    const m = buildDefaultMatrix();
    for (const p of cached) {
      if (m[p.moduleName]) {
        for (const perm of PERMS) {
          m[p.moduleName][perm.key] = Boolean((p as unknown as Record<string, unknown>)[perm.key]);
        }
      }
    }
    setMatrix(m);
  };

  const togglePerm = (mod: string, perm: string, val: boolean) => {
    setMatrix((m) => ({
      ...m,
      [mod]: { ...m[mod], [perm]: val },
    }));
  };

  const toggleRow = (mod: string, all: boolean) => {
    setMatrix((m) => {
      const row: { [k: string]: boolean } = {};
      for (const p of PERMS) row[p.key] = all;
      return { ...m, [mod]: row };
    });
  };

  const toggleCol = (perm: string, all: boolean) => {
    setMatrix((m) => {
      const next = { ...m };
      for (const mod of MODULES) {
        next[mod.key] = { ...next[mod.key], [perm]: all };
      }
      return next;
    });
  };

  const savePermissions = async () => {
    if (!selectedRoleId) return;
    const permissions: RolePermissionInput[] = MODULES.map((mod) => ({
      moduleName: mod.key,
      canView: Boolean(matrix[mod.key]?.["canView"]),
      canCreate: Boolean(matrix[mod.key]?.["canCreate"]),
      canEdit: Boolean(matrix[mod.key]?.["canEdit"]),
      canDelete: Boolean(matrix[mod.key]?.["canDelete"]),
      canApprove: Boolean(matrix[mod.key]?.["canApprove"]),
      canExport: Boolean(matrix[mod.key]?.["canExport"]),
      canImport: false,
      canPrint: Boolean(matrix[mod.key]?.["canPrint"]),
      canScanQr: Boolean(matrix[mod.key]?.["canScanQr"]),
    }));
    await upsertPermMut.mutateAsync({ roleId: selectedRoleId, data: { permissions } });
    await qc.invalidateQueries({ queryKey: getGetRolePermissionsQueryKey(selectedRoleId) });
    alert("Đã lưu quyền hạn!");
  };

  const openCreateRole = () => {
    setEditingRole(null);
    setRoleName("");
    setRoleDesc("");
    setRoleOpen(true);
  };

  const openEditRole = (r: RoleRow) => {
    setEditingRole(r);
    setRoleName(r.name);
    setRoleDesc(r.description ?? "");
    setRoleOpen(true);
  };

  const handleSaveRole = async () => {
    if (editingRole) {
      await updateMut.mutateAsync({ id: editingRole.id, data: { name: roleName, description: roleDesc || null } });
    } else {
      await createMut.mutateAsync({ data: { name: roleName, description: roleDesc || null } });
    }
    await qc.invalidateQueries({ queryKey: getListRolesQueryKey() });
    setRoleOpen(false);
  };

  const handleDeleteRole = async (id: number) => {
    if (!confirm("Xóa vai trò này?")) return;
    await deleteMut.mutateAsync({ id });
    if (selectedRoleId === id) setSelectedRoleId(null);
    await qc.invalidateQueries({ queryKey: getListRolesQueryKey() });
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-6 h-6 text-purple-600" />
        <h1 className="text-2xl font-bold">Vai trò & Quyền hạn</h1>
      </div>

      <div className="grid grid-cols-12 gap-4">
        <div className="col-span-3">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Danh sách vai trò</CardTitle>
                <Button size="sm" onClick={openCreateRole}>
                  <Plus className="w-3 h-3" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {roles.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-muted border-b last:border-0 ${selectedRoleId === r.id ? "bg-muted font-medium" : ""}`}
                  onClick={() => loadPermsForRole(r.id)}
                >
                  <span className="text-sm">{r.name}</span>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); openEditRole(r); }}>
                      <Pencil className="w-3 h-3" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-6 w-6" onClick={(e) => { e.stopPropagation(); handleDeleteRole(r.id); }}>
                      <Trash2 className="w-3 h-3 text-red-500" />
                    </Button>
                  </div>
                </div>
              ))}
              {roles.length === 0 && (
                <p className="px-4 py-3 text-sm text-muted-foreground">Chưa có vai trò</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="col-span-9">
          {selectedRoleId ? (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">
                    Ma trận quyền — {roles.find((r) => r.id === selectedRoleId)?.name}
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={refreshMatrix}>Tải quyền</Button>
                    <Button size="sm" onClick={savePermissions}>Lưu quyền hạn</Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-40">Phân hệ</TableHead>
                        {PERMS.map((p) => (
                          <TableHead key={p.key} className="text-center w-16">
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-xs">{p.label}</span>
                              <Checkbox
                                checked={MODULES.every((m) => Boolean(matrix[m.key]?.[p.key]))}
                                onCheckedChange={(v) => toggleCol(p.key, Boolean(v))}
                              />
                            </div>
                          </TableHead>
                        ))}
                        <TableHead className="text-center w-16">Tất cả</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {MODULES.map((mod) => {
                        const allChecked = PERMS.every((p) => Boolean(matrix[mod.key]?.[p.key]));
                        return (
                          <TableRow key={mod.key}>
                            <TableCell className="font-medium text-sm">{mod.label}</TableCell>
                            {PERMS.map((p) => (
                              <TableCell key={p.key} className="text-center">
                                <Checkbox
                                  checked={Boolean(matrix[mod.key]?.[p.key])}
                                  onCheckedChange={(v) => togglePerm(mod.key, p.key, Boolean(v))}
                                />
                              </TableCell>
                            ))}
                            <TableCell className="text-center">
                              <Checkbox
                                checked={allChecked}
                                onCheckedChange={(v) => toggleRow(mod.key, Boolean(v))}
                              />
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center justify-center h-48 text-muted-foreground">
              Chọn vai trò để xem và chỉnh sửa quyền hạn
            </div>
          )}
        </div>
      </div>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingRole ? "Sửa vai trò" : "Thêm vai trò"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Tên vai trò *</Label>
              <Input value={roleName} onChange={(e) => setRoleName(e.target.value)} />
            </div>
            <div>
              <Label>Mô tả</Label>
              <Input value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRoleOpen(false)}>Hủy</Button>
            <Button onClick={handleSaveRole}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
