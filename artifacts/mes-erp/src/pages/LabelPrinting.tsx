import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import * as XLSX from "xlsx";
import { format } from "date-fns";
import {
  useListProducts,
  useListProductionOrders,
  useListLabelTemplates,
  useGetLabelTemplate,
  useCreateLabelRecordBatch,
  getListLabelRecordsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Printer, Download, Eye, PackageCheck } from "lucide-react";

interface LabelData {
  qrId: string;
  productCode: string;
  internalCode: string;
  productName: string;
  quantity: number;
  boxNumber: number;
  totalBoxes: number;
  date: string;
  productionOrder: string;
  lotNumber: string;
  customerName: string;
  qrContent: string;
}

function QRCanvas({ value, size = 100 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current && value) {
      QRCode.toCanvas(ref.current, value, { width: size, margin: 1 }).catch(() => {});
    }
  }, [value, size]);
  return <canvas ref={ref} style={{ display: "block" }} />;
}

function LabelCard({ label }: { label: LabelData }) {
  return (
    <div
      className="label-card border-2 border-black rounded p-3 text-xs"
      style={{ width: "280px", minHeight: "160px", pageBreakInside: "avoid" }}
    >
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1 space-y-0.5">
          <div className="flex items-center gap-1 mb-1">
            <Badge variant="default" className="text-xs bg-green-600">QC PASS</Badge>
          </div>
          <p className="font-bold text-base leading-tight">{label.productCode}</p>
          {label.internalCode !== label.productCode && (
            <p className="text-gray-500">NB: {label.internalCode}</p>
          )}
          <p className="font-semibold leading-tight">{label.productName}</p>
          {label.customerName && <p className="text-gray-600">KH: {label.customerName}</p>}
          <div className="mt-1 space-y-0.5">
            <p>
              <span className="text-gray-500">SL: </span>
              <span className="font-bold text-base">{label.quantity} pcs</span>
            </p>
            <p>
              <span className="text-gray-500">Thùng: </span>
              <span className="font-semibold">
                {label.boxNumber}/{label.totalBoxes}
                {label.boxNumber === label.totalBoxes && label.quantity % (label.quantity > 0 ? 1 : 1) === 0 ? "" : ""}
              </span>
            </p>
            <p>
              <span className="text-gray-500">Ngày SX: </span>
              <span>{label.date}</span>
            </p>
            {label.productionOrder && (
              <p>
                <span className="text-gray-500">LSX: </span>
                <span>{label.productionOrder}</span>
              </p>
            )}
            {label.lotNumber && (
              <p>
                <span className="text-gray-500">Lot: </span>
                <span>{label.lotNumber}</span>
              </p>
            )}
          </div>
        </div>
        <div className="flex-shrink-0">
          <QRCanvas value={label.qrContent} size={90} />
          <p className="text-center text-gray-400 mt-0.5" style={{ fontSize: "9px" }}>
            {label.qrId.slice(-8)}
          </p>
        </div>
      </div>
    </div>
  );
}

export function LabelPrinting() {
  const qc = useQueryClient();
  const { data: products } = useListProducts();
  const { data: orders } = useListProductionOrders();
  const { data: templates } = useListLabelTemplates();
  const batchCreate = useCreateLabelRecordBatch();

  const [productId, setProductId] = useState("");
  const [orderId, setOrderId] = useState("");
  const [totalQty, setTotalQty] = useState("");
  const [qtyPerBox, setQtyPerBox] = useState("");
  const [templateId, setTemplateId] = useState("");
  const [lotNumber, setLotNumber] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [generatedLabels, setGeneratedLabels] = useState<LabelData[]>([]);
  const [saving, setSaving] = useState(false);

  const { data: selectedTemplate } = useGetLabelTemplate(
    templateId ? Number(templateId) : 0,
    { query: { enabled: !!templateId } as any }
  );

  const product = products?.find((p) => String(p.id) === productId);
  const order = orders?.find((o: any) => String(o.id) === orderId);

  const total = parseInt(totalQty) || 0;
  const perBox = parseInt(qtyPerBox) || 0;
  const fullBoxes = perBox > 0 ? Math.floor(total / perBox) : 0;
  const remainder = perBox > 0 ? total % perBox : 0;
  const totalBoxes = fullBoxes + (remainder > 0 ? 1 : 0);

  const buildLabels = (): LabelData[] => {
    if (!product || total <= 0 || perBox <= 0) return [];
    const today = format(new Date(), "dd/MM/yyyy");
    const productCode = (product as any).customerCode || product.sku;
    const internalCode = product.sku;
    const productionOrderCode = (order as any)?.code ?? "";
    const labels: LabelData[] = [];
    for (let i = 1; i <= fullBoxes; i++) {
      const qrId = crypto.randomUUID();
      const qrContent = JSON.stringify({
        id: qrId,
        code: productCode,
        order: productionOrderCode,
        qty: perBox,
        box: `${i}/${totalBoxes}`,
        date: today,
      });
      labels.push({
        qrId,
        productCode,
        internalCode,
        productName: product.name,
        quantity: perBox,
        boxNumber: i,
        totalBoxes,
        date: today,
        productionOrder: productionOrderCode,
        lotNumber,
        customerName: "",
        qrContent,
      });
    }
    if (remainder > 0) {
      const qrId = crypto.randomUUID();
      const qrContent = JSON.stringify({
        id: qrId,
        code: productCode,
        order: productionOrderCode,
        qty: remainder,
        box: `${totalBoxes}/${totalBoxes}`,
        date: today,
      });
      labels.push({
        qrId,
        productCode,
        internalCode,
        productName: product.name,
        quantity: remainder,
        boxNumber: totalBoxes,
        totalBoxes,
        date: today,
        productionOrder: productionOrderCode,
        lotNumber,
        customerName: "",
        qrContent,
      });
    }
    return labels;
  };

  const handlePreview = () => {
    const labels = buildLabels();
    setGeneratedLabels(labels);
    setPreviewOpen(true);
  };

  const handleSaveAndPrint = async () => {
    const labels = buildLabels();
    if (labels.length === 0) return;
    setSaving(true);
    try {
      await batchCreate.mutateAsync({
        data: {
          records: labels.map((l) => ({
            productCode: l.productCode,
            productName: l.productName,
            quantity: l.quantity,
            boxNumber: l.boxNumber,
            totalBoxes: l.totalBoxes,
            productionOrder: l.productionOrder || null,
            lotNumber: l.lotNumber || null,
            customerName: l.customerName || null,
            qrCode: l.qrId,
          })),
        },
      });
      qc.invalidateQueries({ queryKey: getListLabelRecordsQueryKey() });
      setGeneratedLabels(labels);
      setPreviewOpen(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadExcel = async () => {
    const labels = buildLabels();
    if (labels.length === 0) return;

    const wb = XLSX.utils.book_new();

    if (selectedTemplate && selectedTemplate.fileData) {
      const mapping: Array<{ cell: string; variable: string }> = JSON.parse(
        selectedTemplate.mappingJson || "[]"
      );

      for (const label of labels) {
        const tmplWb = XLSX.read(selectedTemplate.fileData, { type: "base64" });
        const tmplWs = tmplWb.Sheets[tmplWb.SheetNames[0]];
        const ws: XLSX.WorkSheet = { ...tmplWs };

        const getVar = (v: string): string => {
          switch (v) {
            case "#productCode": return label.productCode;
            case "#internalCode": return label.internalCode;
            case "#productName": return label.productName;
            case "#quantity": return String(label.quantity);
            case "#boxNumber": return String(label.boxNumber);
            case "#totalBoxes": return String(label.totalBoxes);
            case "#date": return label.date;
            case "#productionOrder": return label.productionOrder;
            case "#lotNumber": return label.lotNumber;
            case "#customerName": return label.customerName;
            case "#qrCode": return label.qrContent;
            default: return v;
          }
        };

        for (const { cell, variable } of mapping) {
          if (cell && variable) {
            ws[cell] = { v: getVar(variable), t: "s", w: getVar(variable) };
          }
        }

        XLSX.utils.book_append_sheet(
          wb,
          ws,
          `Tem ${label.boxNumber}`
        );
      }
    } else {
      const rows = labels.map((l) => ({
        "Mã sản phẩm": l.productCode,
        "Mã NB": l.internalCode,
        "Tên sản phẩm": l.productName,
        "Số lượng": l.quantity,
        "Thùng số": l.boxNumber,
        "Tổng thùng": l.totalBoxes,
        "Ngày SX": l.date,
        "Lệnh SX": l.productionOrder,
        "Lot": l.lotNumber,
        "QR Content": l.qrContent,
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, "Tem nhãn");
    }

    XLSX.writeFile(wb, `tem_nhan_${format(new Date(), "yyyyMMdd_HHmm")}.xlsx`);
  };

  const canGenerate = !!product && total > 0 && perBox > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <PackageCheck className="w-7 h-7 text-green-600" />
        <h2 className="text-2xl font-bold tracking-tight">In tem QC PASS</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Thông tin in tem</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label>Sản phẩm *</Label>
              <Select value={productId} onValueChange={setProductId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn sản phẩm..." />
                </SelectTrigger>
                <SelectContent>
                  {products?.map((p) => (
                    <SelectItem key={p.id} value={String(p.id)}>
                      {p.sku} — {p.name}
                      {(p as any).customerCode && (
                        <span className="ml-1 text-blue-600">
                          (KH: {(p as any).customerCode})
                        </span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label>Lệnh sản xuất</Label>
              <Select value={orderId} onValueChange={setOrderId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn lệnh SX (tuỳ chọn)..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Không chọn —</SelectItem>
                  {orders?.map((o: any) => (
                    <SelectItem key={o.id} value={String(o.id)}>
                      {o.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Tổng số lượng (pcs) *</Label>
                <Input
                  type="number"
                  min={1}
                  value={totalQty}
                  onChange={(e) => setTotalQty(e.target.value)}
                  placeholder="VD: 1050"
                />
              </div>
              <div className="space-y-1">
                <Label>SL / thùng (pcs) *</Label>
                <Input
                  type="number"
                  min={1}
                  value={qtyPerBox}
                  onChange={(e) => setQtyPerBox(e.target.value)}
                  placeholder="VD: 100"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label>Số Lot (tuỳ chọn)</Label>
              <Input
                value={lotNumber}
                onChange={(e) => setLotNumber(e.target.value)}
                placeholder="VD: LOT-2026-001"
              />
            </div>

            <div className="space-y-1">
              <Label>Mẫu tem Excel</Label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger>
                  <SelectValue placeholder="Chọn mẫu tem (tuỳ chọn)..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— Mặc định (không dùng mẫu) —</SelectItem>
                  {templates?.map((t) => (
                    <SelectItem key={t.id} value={String(t.id)}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Kết quả tính toán</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {canGenerate ? (
              <div className="space-y-3">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tổng số lượng:</span>
                    <span className="font-bold">{total.toLocaleString()} pcs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">SL / thùng:</span>
                    <span className="font-bold">{perBox} pcs</span>
                  </div>
                  <div className="border-t border-green-200 my-2" />
                  <div className="flex justify-between text-green-700">
                    <span className="font-semibold">Tem thùng đầy:</span>
                    <span className="font-bold text-lg">{fullBoxes} tem</span>
                  </div>
                  {remainder > 0 && (
                    <div className="flex justify-between text-amber-700">
                      <span className="font-semibold">Tem lẻ (dư {remainder} pcs):</span>
                      <span className="font-bold text-lg">1 tem</span>
                    </div>
                  )}
                  <div className="border-t border-green-200 my-2" />
                  <div className="flex justify-between text-blue-700">
                    <span className="font-semibold">Tổng số tem:</span>
                    <span className="font-bold text-xl">{totalBoxes} tem</span>
                  </div>
                </div>

                {product && (
                  <div className="p-3 bg-gray-50 rounded border text-sm space-y-1">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-gray-500">
                      Mã in: <strong>{(product as any).customerCode || product.sku}</strong>
                      {(product as any).customerCode && (
                        <span className="ml-2 text-gray-400">(NB: {product.sku})</span>
                      )}
                    </p>
                    {order && (
                      <p className="text-gray-500">
                        LSX: <strong>{(order as any).code}</strong>
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-2">
                  <Button variant="outline" onClick={handlePreview} className="w-full gap-2">
                    <Eye className="w-4 h-4" />
                    Xem trước tem
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownloadExcel}
                    className="w-full gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Tải Excel
                    {selectedTemplate ? ` (${selectedTemplate.name})` : " (mặc định)"}
                  </Button>
                  <Button
                    onClick={handleSaveAndPrint}
                    className="w-full gap-2 bg-green-600 hover:bg-green-700"
                    disabled={saving}
                  >
                    <Printer className="w-4 h-4" />
                    {saving ? "Đang lưu..." : "Lưu & In tem"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-gray-400">
                <PackageCheck className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>Chọn sản phẩm và nhập số lượng để tính toán</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-green-600" />
              Xem trước tem QC PASS — {generatedLabels.length} tem
            </DialogTitle>
          </DialogHeader>

          <div className="flex gap-3 mb-4">
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              className="gap-1"
            >
              <Printer className="w-4 h-4" />
              In (Ctrl+P)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleDownloadExcel}
              className="gap-1"
            >
              <Download className="w-4 h-4" />
              Tải Excel
            </Button>
          </div>

          <div
            id="label-print-area"
            className="flex flex-wrap gap-4 justify-start"
          >
            {generatedLabels.map((label) => (
              <LabelCard key={label.qrId} label={label} />
            ))}
          </div>

          <style>{`
            @media print {
              body * { visibility: hidden; }
              #label-print-area, #label-print-area * { visibility: visible; }
              #label-print-area { position: fixed; left: 0; top: 0; }
              .label-card { margin: 4mm; }
            }
          `}</style>
        </DialogContent>
      </Dialog>
    </div>
  );
}
