import { useState, useRef } from "react";
import * as XLSX from "xlsx";
import {
  useListLabelTemplates,
  useCreateLabelTemplate,
  useUpdateLabelTemplate,
  useDeleteLabelTemplate,
  getListLabelTemplatesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Edit2, Upload, FileSpreadsheet, Info } from "lucide-react";
import { format } from "date-fns";

const VARIABLES = [
  { value: "#productCode", label: "#productCode — Mã sản phẩm (ưu tiên mã KH)" },
  { value: "#internalCode", label: "#internalCode — Mã nội bộ (SKU)" },
  { value: "#productName", label: "#productName — Tên sản phẩm" },
  { value: "#quantity", label: "#quantity — Số lượng" },
  { value: "#boxNumber", label: "#boxNumber — Số thùng" },
  { value: "#totalBoxes", label: "#totalBoxes — Tổng số thùng" },
  { value: "#date", label: "#date — Ngày sản xuất" },
  { value: "#productionOrder", label: "#productionOrder — Mã lệnh sản xuất" },
  { value: "#lotNumber", label: "#lotNumber — Số Lot" },
  { value: "#customerName", label: "#customerName — Tên khách hàng" },
  { value: "#qrCode", label: "#qrCode — Nội dung QR" },
];

interface MappingRow {
  cell: string;
  variable: string;
}

interface TemplateForm {
  name: string;
  fileData: string;
  fileName: string;
  mappingRows: MappingRow[];
}

const emptyForm: TemplateForm = {
  name: "",
  fileData: "",
  fileName: "",
  mappingRows: [{ cell: "", variable: "" }],
};

export function LabelTemplates() {
  const qc = useQueryClient();
  const { data: templates, isLoading } = useListLabelTemplates();
  const createMut = useCreateLabelTemplate();
  const updateMut = useUpdateLabelTemplate();
  const deleteMut = useDeleteLabelTemplate();

  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<TemplateForm>(emptyForm);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewTemplate, setPreviewTemplate] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: getListLabelTemplatesQueryKey() });

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setOpen(true);
  };

  const openEdit = (t: any) => {
    setEditId(t.id);
    const mapping: MappingRow[] = JSON.parse(t.mappingJson || "[]");
    setForm({
      name: t.name,
      fileData: t.fileData,
      fileName: "(template đã lưu)",
      mappingRows: mapping.length > 0 ? mapping : [{ cell: "", variable: "" }],
    });
    setOpen(true);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const arrayBuffer = ev.target?.result as ArrayBuffer;
      const uint8 = new Uint8Array(arrayBuffer);
      let binary = "";
      uint8.forEach((b) => (binary += String.fromCharCode(b)));
      const base64 = btoa(binary);
      setForm((f) => ({ ...f, fileData: base64, fileName: file.name }));
      if (fileRef.current) fileRef.current.value = "";
    };
    reader.readAsArrayBuffer(file);
  };

  const addRow = () =>
    setForm((f) => ({
      ...f,
      mappingRows: [...f.mappingRows, { cell: "", variable: "" }],
    }));

  const removeRow = (i: number) =>
    setForm((f) => ({
      ...f,
      mappingRows: f.mappingRows.filter((_, idx) => idx !== i),
    }));

  const setRow = (i: number, key: keyof MappingRow, val: string) =>
    setForm((f) => ({
      ...f,
      mappingRows: f.mappingRows.map((r, idx) =>
        idx === i ? { ...r, [key]: val } : r
      ),
    }));

  const handleSave = async () => {
    if (!form.name.trim() || !form.fileData) return;
    const validRows = form.mappingRows.filter(
      (r) => r.cell.trim() && r.variable
    );
    const mappingJson = JSON.stringify(validRows);
    const payload = {
      name: form.name.trim(),
      fileData: form.fileData,
      mappingJson,
    };
    if (editId) {
      await updateMut.mutateAsync({ id: editId, data: payload });
    } else {
      await createMut.mutateAsync({ data: payload });
    }
    invalidate();
    setOpen(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Xoá mẫu tem này?")) return;
    await deleteMut.mutateAsync({ id });
    invalidate();
  };

  const handlePreviewTemplate = (t: any) => {
    setPreviewTemplate(t);
    setPreviewOpen(true);
  };

  const downloadTemplate = (t: any) => {
    const binary = atob(t.fileData);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${t.name}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <FileSpreadsheet className="w-7 h-7 text-blue-600" />
          <h2 className="text-2xl font-bold tracking-tight">Cấu hình mẫu tem</h2>
        </div>
        <Button onClick={openCreate} className="gap-2">
          <Plus className="w-4 h-4" />
          Thêm mẫu tem
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Danh sách mẫu tem</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded text-sm text-blue-800 flex gap-2">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              Upload file Excel mẫu tem, sau đó cấu hình các ô (cell) tương ứng với dữ liệu
              hệ thống. Khi in tem, hệ thống sẽ điền dữ liệu vào đúng các ô đã cấu hình.
            </div>
          </div>

          {isLoading ? (
            <p className="text-center py-8 text-gray-400">Đang tải...</p>
          ) : !templates?.length ? (
            <div className="text-center py-12 text-gray-400">
              <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Chưa có mẫu tem nào</p>
              <p className="text-sm">Nhấn "Thêm mẫu tem" để bắt đầu</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên mẫu</TableHead>
                  <TableHead>Số ô cấu hình</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((t) => {
                  const mapping = JSON.parse(t.mappingJson || "[]");
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="font-medium">{t.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{mapping.length} ô</Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(t.createdAt), "dd/MM/yyyy HH:mm")}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handlePreviewTemplate(t)}
                          >
                            Xem mapping
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => downloadTemplate(t)}
                          >
                            Tải mẫu
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEdit(t)}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-500 hover:text-red-700"
                            onClick={() => handleDelete(t.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editId ? "Chỉnh sửa mẫu tem" : "Thêm mẫu tem mới"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Tên mẫu *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="VD: Mẫu tem Toyota A4"
              />
            </div>

            <div className="space-y-1">
              <Label>File Excel mẫu *</Label>
              <div className="flex gap-2 items-center">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileRef.current?.click()}
                  className="gap-2"
                >
                  <Upload className="w-4 h-4" />
                  Chọn file .xlsx
                </Button>
                {form.fileName && (
                  <span className="text-sm text-green-600">{form.fileName}</span>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleFileUpload}
              />
              {!form.fileData && (
                <p className="text-xs text-red-500">Vui lòng upload file Excel mẫu</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Cấu hình mapping ô (cell → biến)</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={addRow}
                  className="gap-1 h-7 text-xs"
                >
                  <Plus className="w-3 h-3" />
                  Thêm ô
                </Button>
              </div>

              <div className="border rounded p-1 space-y-1">
                <div className="grid grid-cols-[100px_1fr_32px] gap-1 text-xs font-medium text-gray-500 px-2 py-1">
                  <span>Ô (cell)</span>
                  <span>Biến dữ liệu</span>
                  <span />
                </div>
                {form.mappingRows.map((row, i) => (
                  <div key={i} className="grid grid-cols-[100px_1fr_32px] gap-1 items-center">
                    <Input
                      value={row.cell}
                      onChange={(e) => setRow(i, "cell", e.target.value.toUpperCase())}
                      placeholder="VD: A2"
                      className="h-8 text-sm"
                    />
                    <Select
                      value={row.variable}
                      onValueChange={(v) => setRow(i, "variable", v)}
                    >
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="Chọn biến..." />
                      </SelectTrigger>
                      <SelectContent>
                        {VARIABLES.map((v) => (
                          <SelectItem key={v.value} value={v.value} className="text-xs">
                            {v.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-red-400 hover:text-red-600"
                      onClick={() => removeRow(i)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="p-2 bg-gray-50 rounded text-xs text-gray-600">
                <strong>Ví dụ:</strong> A2 = #productCode, B2 = #quantity, C2 = #boxNumber, D2 = #date
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Huỷ
            </Button>
            <Button
              onClick={handleSave}
              disabled={!form.name.trim() || !form.fileData}
            >
              {editId ? "Cập nhật" : "Lưu mẫu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Mapping: {previewTemplate?.name}
            </DialogTitle>
          </DialogHeader>
          {previewTemplate && (
            <div className="space-y-3">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ô (cell)</TableHead>
                    <TableHead>Biến dữ liệu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {JSON.parse(previewTemplate.mappingJson || "[]").map(
                    (row: MappingRow, i: number) => (
                      <TableRow key={i}>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">{row.cell}</Badge>
                        </TableCell>
                        <TableCell className="font-mono text-blue-600">
                          {row.variable}
                        </TableCell>
                      </TableRow>
                    )
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
