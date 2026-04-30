import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { useListProducts, useListProductionOrders } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Download, Printer } from "lucide-react";

function QRCanvas({ value, size = 200 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current && value) {
      QRCode.toCanvas(ref.current, value, { width: size, margin: 1 }).catch(() => {});
    }
  }, [value, size]);
  return <canvas ref={ref} />;
}

export function Barcode() {
  const { data: products } = useListProducts();
  const { data: orders } = useListProductionOrders();
  const [custom, setCustom] = useState("");
  const [productId, setProductId] = useState("");
  const [orderId, setOrderId] = useState("");

  const handlePrint = () => window.print();

  const downloadQR = async (value: string, name: string) => {
    const url = await QRCode.toDataURL(value, { width: 512, margin: 2 });
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.png`;
    a.click();
  };

  const product = products?.find((p) => String(p.id) === productId);
  const order = orders?.find((o: any) => String(o.id) === orderId);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold tracking-tight">Mã vạch / QR Code</h2>
      <Tabs defaultValue="custom">
        <TabsList>
          <TabsTrigger value="custom">Tùy chỉnh</TabsTrigger>
          <TabsTrigger value="product">Sản phẩm</TabsTrigger>
          <TabsTrigger value="order">Lệnh sản xuất</TabsTrigger>
          <TabsTrigger value="batch">In hàng loạt</TabsTrigger>
        </TabsList>

        <TabsContent value="custom">
          <Card>
            <CardHeader><CardTitle>Tạo mã QR tùy chỉnh</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>Nội dung</Label><Input value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Nhập text/URL/mã..." /></div>
              {custom && (
                <div className="flex flex-col items-center gap-3 p-6 border rounded-md">
                  <QRCanvas value={custom} size={250} />
                  <p className="text-xs font-mono text-muted-foreground break-all">{custom}</p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => downloadQR(custom, "qrcode")}><Download className="mr-2 h-4 w-4" /> Tải xuống</Button>
                    <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> In</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="product">
          <Card>
            <CardHeader><CardTitle>Mã QR sản phẩm</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>Sản phẩm</Label>
                <Select value={productId} onValueChange={setProductId}>
                  <SelectTrigger><SelectValue placeholder="Chọn sản phẩm" /></SelectTrigger>
                  <SelectContent>{products?.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.sku} — {p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {product && (
                <div className="flex flex-col items-center gap-3 p-6 border rounded-md">
                  <QRCanvas value={`PROD:${product.sku}`} size={250} />
                  <div className="text-center">
                    <div className="font-bold">{product.name}</div>
                    <div className="font-mono text-sm text-muted-foreground">PROD:{product.sku}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => downloadQR(`PROD:${product.sku}`, product.sku)}><Download className="mr-2 h-4 w-4" /> Tải xuống</Button>
                    <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> In</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="order">
          <Card>
            <CardHeader><CardTitle>Mã QR lệnh sản xuất</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div><Label>Lệnh sản xuất</Label>
                <Select value={orderId} onValueChange={setOrderId}>
                  <SelectTrigger><SelectValue placeholder="Chọn LSX" /></SelectTrigger>
                  <SelectContent>{orders?.map((o: any) => <SelectItem key={o.id} value={String(o.id)}>{o.code} — {o.productName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              {order && (
                <div className="flex flex-col items-center gap-3 p-6 border rounded-md">
                  <QRCanvas value={`LSX:${order.code}`} size={250} />
                  <div className="text-center">
                    <div className="font-bold">{order.productName}</div>
                    <div className="font-mono text-sm text-muted-foreground">LSX:{order.code}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => downloadQR(`LSX:${order.code}`, order.code)}><Download className="mr-2 h-4 w-4" /> Tải xuống</Button>
                    <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> In</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="batch">
          <Card>
            <CardHeader>
              <CardTitle className="flex justify-between items-center">In tem QR hàng loạt — Tất cả sản phẩm
                <Button size="sm" variant="outline" onClick={handlePrint}><Printer className="mr-2 h-4 w-4" /> In trang này</Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 md:grid-cols-4 gap-4 print:grid-cols-4">
                {products?.map((p) => (
                  <div key={p.id} className="border rounded p-3 flex flex-col items-center text-center">
                    <QRCanvas value={`PROD:${p.sku}`} size={120} />
                    <div className="text-xs font-mono mt-2">{p.sku}</div>
                    <div className="text-xs font-medium truncate w-full">{p.name}</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
