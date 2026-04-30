import { useState, useEffect } from "react";
import { useGetCompanyInfo, useUpdateCompanyInfo, getGetCompanyInfoQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Building2, Save } from "lucide-react";
import { toast } from "sonner";

type CompanyForm = {
  name: string; taxCode: string; address: string; phone: string;
  email: string; website: string; representative: string;
  bankAccount: string; bankName: string; notes: string;
};
const empty: CompanyForm = { name: "", taxCode: "", address: "", phone: "", email: "", website: "", representative: "", bankAccount: "", bankName: "", notes: "" };

export function MasterCompany() {
  const qc = useQueryClient();
  const { data, isLoading } = useGetCompanyInfo();
  const updateMut = useUpdateCompanyInfo();
  const [form, setForm] = useState<CompanyForm>(empty);
  const setF = (k: keyof CompanyForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (data) {
      setForm({
        name: data.name ?? "",
        taxCode: data.taxCode ?? "",
        address: data.address ?? "",
        phone: data.phone ?? "",
        email: data.email ?? "",
        website: data.website ?? "",
        representative: data.representative ?? "",
        bankAccount: data.bankAccount ?? "",
        bankName: data.bankName ?? "",
        notes: data.notes ?? "",
      });
    }
  }, [data]);

  const handleSave = async () => {
    if (!form.name) { toast.error("Tên công ty không được để trống"); return; }
    await updateMut.mutateAsync({
      data: {
        name: form.name,
        taxCode: form.taxCode || null,
        address: form.address || null,
        phone: form.phone || null,
        email: form.email || null,
        website: form.website || null,
        representative: form.representative || null,
        bankAccount: form.bankAccount || null,
        bankName: form.bankName || null,
        notes: form.notes || null,
      },
    });
    await qc.invalidateQueries({ queryKey: getGetCompanyInfoQueryKey() });
    toast.success("Đã lưu thông tin công ty");
  };

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Building2 className="h-7 w-7 text-primary" />
        <h2 className="text-2xl font-bold tracking-tight">Thông Tin Công Ty</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Thông tin chung</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Tên công ty <span className="text-red-500">*</span></Label>
              <Input value={form.name} onChange={(e) => setF("name", e.target.value)} placeholder="Công ty TNHH Thiên Việt Thanh" />
            </div>
            <div className="space-y-1.5">
              <Label>Mã số thuế</Label>
              <Input value={form.taxCode} onChange={(e) => setF("taxCode", e.target.value)} placeholder="0312345678" />
            </div>
            <div className="space-y-1.5">
              <Label>Người đại diện pháp lý</Label>
              <Input value={form.representative} onChange={(e) => setF("representative", e.target.value)} placeholder="Nguyễn Văn A" />
            </div>
            <div className="space-y-1.5">
              <Label>Địa chỉ</Label>
              <Textarea value={form.address} onChange={(e) => setF("address", e.target.value)} placeholder="KCN Tân Bình, Quận Tân Phú, TP.HCM" rows={2} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Liên hệ & Ngân hàng</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label>Số điện thoại</Label>
              <Input value={form.phone} onChange={(e) => setF("phone", e.target.value)} placeholder="028 3812 4567" />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => setF("email", e.target.value)} placeholder="info@company.vn" />
            </div>
            <div className="space-y-1.5">
              <Label>Website</Label>
              <Input value={form.website} onChange={(e) => setF("website", e.target.value)} placeholder="www.company.vn" />
            </div>
            <div className="space-y-1.5">
              <Label>Số tài khoản ngân hàng</Label>
              <Input value={form.bankAccount} onChange={(e) => setF("bankAccount", e.target.value)} placeholder="0021001234567" />
            </div>
            <div className="space-y-1.5">
              <Label>Tên ngân hàng – Chi nhánh</Label>
              <Input value={form.bankName} onChange={(e) => setF("bankName", e.target.value)} placeholder="Vietcombank – CN Tân Bình" />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Ghi chú</CardTitle></CardHeader>
          <CardContent>
            <Textarea value={form.notes} onChange={(e) => setF("notes", e.target.value)} placeholder="Ghi chú thêm..." rows={3} />
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={updateMut.isPending}>
          <Save className="mr-2 h-4 w-4" />
          {updateMut.isPending ? "Đang lưu..." : "Lưu thông tin"}
        </Button>
      </div>
    </div>
  );
}
