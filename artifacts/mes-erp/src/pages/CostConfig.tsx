import { useState, useEffect } from "react";
import { useGetCostConfig, useUpsertCostConfig, getGetCostConfigQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings, Save, CheckCircle } from "lucide-react";

type ConfigForm = {
  laborCostPerHour: string;
  overheadPercent: string;
  workingHoursPerMonth: string;
};

function fmt(n: number) { return n.toLocaleString("vi-VN"); }

export function CostConfig() {
  const qc = useQueryClient();
  const { data: config, isLoading } = useGetCostConfig();
  const upsertMut = useUpsertCostConfig();

  const [form, setForm] = useState<ConfigForm>({
    laborCostPerHour: "50000",
    overheadPercent: "10",
    workingHoursPerMonth: "200",
  });
  const [saved, setSaved] = useState(false);
  const setF = (k: keyof ConfigForm, v: string) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => {
    if (config) {
      setForm({
        laborCostPerHour: String(config.laborCostPerHour),
        overheadPercent: String(config.overheadPercent),
        workingHoursPerMonth: String(config.workingHoursPerMonth),
      });
    }
  }, [config]);

  const handleSave = async () => {
    await upsertMut.mutateAsync({
      data: {
        laborCostPerHour: Number(form.laborCostPerHour),
        overheadPercent: Number(form.overheadPercent),
        workingHoursPerMonth: Number(form.workingHoursPerMonth),
      },
    });
    await qc.invalidateQueries({ queryKey: getGetCostConfigQueryKey() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const monthlyLabor = Number(form.laborCostPerHour) * Number(form.workingHoursPerMonth);
  const exampleCost = 1000000;
  const overheadExample = exampleCost * Number(form.overheadPercent) / 100;

  if (isLoading) return <div className="p-4">Đang tải...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-7 w-7 text-primary" />
        <h2 className="text-2xl font-bold tracking-tight">Cấu hình Chi phí Sản xuất</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông số Chi phí</CardTitle>
            <CardDescription>Cấu hình các mức chi phí dùng cho tính toán P&L</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div>
              <Label className="text-base font-semibold">Chi phí nhân công (đ/giờ)</Label>
              <p className="text-sm text-muted-foreground mb-1">Đơn giá giờ công bình quân của công nhân</p>
              <Input type="number" value={form.laborCostPerHour} onChange={(e) => setF("laborCostPerHour", e.target.value)} />
            </div>
            <div>
              <Label className="text-base font-semibold">Chi phí chung (% trên chi phí SXtt)</Label>
              <p className="text-sm text-muted-foreground mb-1">Overhead = NVL + Nhân công + Máy × tỷ lệ %</p>
              <Input type="number" min="0" max="100" value={form.overheadPercent} onChange={(e) => setF("overheadPercent", e.target.value)} />
            </div>
            <div>
              <Label className="text-base font-semibold">Giờ làm việc / tháng</Label>
              <p className="text-sm text-muted-foreground mb-1">Dùng tính khấu hao theo giờ và chi phí trả góp</p>
              <Input type="number" min="1" value={form.workingHoursPerMonth} onChange={(e) => setF("workingHoursPerMonth", e.target.value)} />
            </div>
            <Button onClick={handleSave} disabled={upsertMut.isPending} className="w-full">
              {saved ? <><CheckCircle className="mr-2 h-4 w-4" />Đã lưu</> : <><Save className="mr-2 h-4 w-4" />Lưu cấu hình</>}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Ước tính chi phí nhân công / tháng</CardTitle></CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-blue-600">{fmt(monthlyLabor)} đ</p>
              <p className="text-sm text-muted-foreground mt-1">
                {fmt(Number(form.workingHoursPerMonth))} giờ × {fmt(Number(form.laborCostPerHour))} đ/giờ
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Ví dụ tính chi phí chung</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Với chi phí trực tiếp = 1,000,000 đ:</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">+ {fmt(Math.round(overheadExample))} đ</p>
              <p className="text-sm text-muted-foreground">Overhead ({form.overheadPercent}%)</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Hướng dẫn cấu hình</CardTitle></CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• <strong>Chi phí nhân công</strong>: Lấy tổng lương tháng ÷ số giờ làm việc</p>
              <p>• <strong>Chi phí chung</strong>: Gồm điện, nước, thuê nhà xưởng, quản lý</p>
              <p>• <strong>Chi phí máy/giờ</strong>: Cấu hình riêng cho từng máy tại trang "Máy ép"</p>
              <p>• <strong>Khấu hao</strong>: Tự tính từ giá mua và tuổi thọ máy</p>
              <p>• <strong>Trả góp</strong>: Cấu hình khoản vay tại trang "Trả góp máy"</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
