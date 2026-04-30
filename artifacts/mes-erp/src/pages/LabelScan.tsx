import { useState } from "react";
import { useGetLabelRecord } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, QrCode, PackageCheck, AlertCircle } from "lucide-react";
import { format } from "date-fns";

export function LabelScan() {
  const [inputValue, setInputValue] = useState("");
  const [queryCode, setQueryCode] = useState("");

  const { data: record, isLoading, isError } = useGetLabelRecord(
    encodeURIComponent(queryCode),
    { query: { enabled: !!queryCode, retry: false } as any }
  );

  const handleSearch = () => {
    let code = inputValue.trim();
    if (!code) return;
    try {
      const parsed = JSON.parse(code);
      if (parsed.id) code = parsed.id;
    } catch {
    }
    setQueryCode(code);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <QrCode className="w-7 h-7 text-purple-600" />
        <h2 className="text-2xl font-bold tracking-tight">Quét QR tem nhãn</h2>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>Tra cứu tem bằng QR code</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label>Quét hoặc nhập mã QR</Label>
            <div className="flex gap-2">
              <Input
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Quét QR hoặc nhập mã tem..."
                className="flex-1"
                autoFocus
              />
              <Button onClick={handleSearch} className="gap-2" disabled={!inputValue.trim()}>
                <Search className="w-4 h-4" />
                Tra cứu
              </Button>
            </div>
            <p className="text-xs text-gray-500">
              Dùng máy quét QR hoặc nhập trực tiếp ID của tem. Nhấn Enter để tìm kiếm.
            </p>
          </div>
        </CardContent>
      </Card>

      {isLoading && queryCode && (
        <Card className="max-w-xl">
          <CardContent className="py-8 text-center text-gray-400">
            Đang tra cứu...
          </CardContent>
        </Card>
      )}

      {isError && queryCode && (
        <Card className="max-w-xl border-red-200">
          <CardContent className="py-6 flex items-center gap-3 text-red-600">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Không tìm thấy tem nhãn</p>
              <p className="text-sm text-red-500">
                Mã QR "<span className="font-mono">{queryCode}</span>" không tồn tại trong hệ thống.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {record && (
        <Card className="max-w-xl border-green-200">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-green-700">
              <PackageCheck className="w-5 h-5" />
              Tìm thấy tem nhãn
              <Badge className="ml-auto bg-green-600">QC PASS</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableBody>
                <TableRow>
                  <TableHead className="w-40 text-gray-500">Mã sản phẩm</TableHead>
                  <TableCell className="font-bold">{record.productCode}</TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="text-gray-500">Tên sản phẩm</TableHead>
                  <TableCell>{record.productName}</TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="text-gray-500">Số lượng</TableHead>
                  <TableCell className="font-semibold">{record.quantity} pcs</TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="text-gray-500">Thùng số</TableHead>
                  <TableCell>
                    {record.boxNumber}/{record.totalBoxes}
                  </TableCell>
                </TableRow>
                {record.productionOrder && (
                  <TableRow>
                    <TableHead className="text-gray-500">Lệnh SX</TableHead>
                    <TableCell>{record.productionOrder}</TableCell>
                  </TableRow>
                )}
                {record.lotNumber && (
                  <TableRow>
                    <TableHead className="text-gray-500">Số Lot</TableHead>
                    <TableCell>{record.lotNumber}</TableCell>
                  </TableRow>
                )}
                {record.customerName && (
                  <TableRow>
                    <TableHead className="text-gray-500">Khách hàng</TableHead>
                    <TableCell>{record.customerName}</TableCell>
                  </TableRow>
                )}
                <TableRow>
                  <TableHead className="text-gray-500">Ngày in tem</TableHead>
                  <TableCell>
                    {format(new Date(record.createdAt), "dd/MM/yyyy HH:mm")}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableHead className="text-gray-500">Trạng thái</TableHead>
                  <TableCell>
                    <Badge className="bg-green-600">Hợp lệ</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
