import { useState } from "react";
import {
  useListUsers, useCreateUser, useUpdateUser, useDeleteUser,
  useLockUser, useUnlockUser, useResetUserPassword,
  useListRoles, useListDepartments, useListPositions,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Users, Plus, Pencil, Trash2, Lock, Unlock, Key } from "lucide-react";
import type { UserRow } from "@workspace/api-client-react";

const ROLE_OPTIONS = ["admin", "director", "manager", "supervisor", "worker", "viewer"];

type UserForm = {
  username: string; password: string; fullName: string; role: string;
  email: string; phone: string; status: string;
  departmentId: string; positionId: string;
};

const NONE = "__none__";
const empty = (): UserForm => ({
  username: "", password: "", fullName: "", role: "worker",
  email: "", phone: "", status: "active", departmentId: NONE, positionId: NONE,
});

export function UsersManagement() {
  const qc = useQueryClient();
  const { data: users = [], isLoading } = useListUsers();
  const { data: roles = [] } = useListRoles();
  const { data: departments = [] } = useListDepartments();
  const { data: positions = [] } = useListPositions();
  const createMut = useCreateUser();
  const updateMut = useUpdateUser();
  const deleteMut = useDeleteUser();
  const lockMut = useLockUser();
  const unlockMut = useUnlockUser();
  const resetPwMut = useResetUserPassword();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState<UserForm>(empty());
  const [search, setSearch] = useState("");
  const [resetPwOpen, setResetPwOpen] = useState(false);
  const [resetPwUserId, setResetPwUserId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const invalidate = () => qc.invalidateQueries({ queryKey: getListUsersQueryKey() });
  const setF = (k: keyof UserForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openCreate = () => { setEditing(null); setForm(empty()); setOpen(true); };
  const openEdit = (u: UserRow) => {
    setEditing(u);
    setForm({
      username: u.username, password: "", fullName: u.fullName, role: u.role,
      email: u.email ?? "", phone: u.phone ?? "", status: u.status,
      departmentId: u.departmentId ? String(u.departmentId) : NONE,
      positionId: u.positionId ? String(u.positionId) : NONE,
    });
    setOpen(true);
  };

  const handleSave = async () => {
    const payload = {
      fullName: form.fullName,
      role: form.role,
      email: form.email || null,
      phone: form.phone || null,
      status: form.status,
      departmentId: form.departmentId && form.departmentId !== NONE ? parseInt(form.departmentId) : null,
      positionId: form.positionId && form.positionId !== NONE ? parseInt(form.positionId) : null,
    };
    if (editing) {
      await updateMut.mutateAsync({ id: editing.id, data: payload });
    } else {
      await createMut.mutateAsync({
        data: { ...payload, username: form.username, password: form.password },
      });
    }
    await invalidate();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xóa người dùng này?")) return;
    await deleteMut.mutateAsync({ id });
    await invalidate();
  };

  const handleLock = async (id: number, locked: boolean) => {
    if (locked) await unlockMut.mutateAsync({ id });
    else await lockMut.mutateAsync({ id });
    await invalidate();
  };

  const handleResetPw = async () => {
    if (!resetPwUserId || !newPassword) return;
    await resetPwMut.mutateAsync({ id: resetPwUserId, data: { newPassword } });
    setResetPwOpen(false);
    setNewPassword("");
    setResetPwUserId(null);
  };

  const filtered = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.fullName.toLowerCase().includes(search.toLowerCase()),
  );

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6 text-blue-600" />
          <h1 className="text-2xl font-bold">Quản lý người dùng</h1>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-1" /> Thêm người dùng
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Danh sách người dùng ({filtered.length})
          </CardTitle>
          <Input
            placeholder="Tìm theo tên đăng nhập hoặc họ tên..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-sm"
          />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên đăng nhập</TableHead>
                <TableHead>Họ tên</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Đăng nhập lần cuối</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.username}</TableCell>
                  <TableCell>{u.fullName}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{u.role}</Badge>
                  </TableCell>
                  <TableCell>{u.email ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={u.status === "active" ? "default" : "destructive"}>
                      {u.status === "active" ? "Hoạt động" : "Bị khóa"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {u.lastLoginAt
                      ? new Date(u.lastLoginAt).toLocaleString("vi-VN")
                      : "Chưa đăng nhập"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(u)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleLock(u.id, u.status === "locked")}
                        title={u.status === "locked" ? "Mở khóa" : "Khóa"}
                      >
                        {u.status === "locked" ? (
                          <Unlock className="w-4 h-4 text-green-600" />
                        ) : (
                          <Lock className="w-4 h-4 text-orange-500" />
                        )}
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setResetPwUserId(u.id);
                          setResetPwOpen(true);
                        }}
                        title="Đặt lại mật khẩu"
                      >
                        <Key className="w-4 h-4 text-blue-500" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(u.id)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa người dùng" : "Thêm người dùng"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            {!editing && (
              <>
                <div>
                  <Label>Tên đăng nhập *</Label>
                  <Input value={form.username} onChange={(e) => setF("username", e.target.value)} />
                </div>
                <div>
                  <Label>Mật khẩu *</Label>
                  <Input type="password" value={form.password} onChange={(e) => setF("password", e.target.value)} />
                </div>
              </>
            )}
            <div>
              <Label>Họ tên *</Label>
              <Input value={form.fullName} onChange={(e) => setF("fullName", e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Vai trò</Label>
                <Select value={form.role} onValueChange={(v) => setF("role", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Trạng thái</Label>
                <Select value={form.status} onValueChange={(v) => setF("status", v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Hoạt động</SelectItem>
                    <SelectItem value="locked">Bị khóa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Email</Label>
                <Input value={form.email} onChange={(e) => setF("email", e.target.value)} />
              </div>
              <div>
                <Label>Điện thoại</Label>
                <Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Phòng ban</Label>
                <Select
                  value={form.departmentId}
                  onValueChange={(v) => setF("departmentId", v)}
                >
                  <SelectTrigger><SelectValue placeholder="Chọn phòng ban" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {departments.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Chức vụ</Label>
                <Select
                  value={form.positionId}
                  onValueChange={(v) => setF("positionId", v)}
                >
                  <SelectTrigger><SelectValue placeholder="Chọn chức vụ" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NONE}>— Không —</SelectItem>
                    {positions.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button onClick={handleSave}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={resetPwOpen} onOpenChange={setResetPwOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Đặt lại mật khẩu</DialogTitle>
          </DialogHeader>
          <div>
            <Label>Mật khẩu mới</Label>
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetPwOpen(false)}>Hủy</Button>
            <Button onClick={handleResetPw}>Xác nhận</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
