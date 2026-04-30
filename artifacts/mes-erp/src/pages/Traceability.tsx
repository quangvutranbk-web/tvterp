import { useState } from "react";
import { useTraceabilitySearch } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Package, Truck, ClipboardList, FlaskConical, XCircle, PackageX } from "lucide-react";

function SectionBadge({ count }: { count: number }) {
  return (
    <Badge variant="secondary" className="ml-2 text-xs">{count}</Badge>
  );
}

function EmptyRow({ cols }: { cols: number }) {
  return <TableRow><TableCell colSpan={cols} className="text-center py-4 text-muted-foreground text-sm">Không tìm thấy kết quả</TableCell></TableRow>;
}

export default function Traceability() {
  const [query, setQuery] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isFetching } = useTraceabilitySearch(
    { query: searchTerm, type: "auto" },
    { query: { enabled: !!searchTerm } as any }
  );

  function handleSearch() {
    if (query.trim()) setSearchTerm(query.trim());
  }

  const d = data ?? {
    query: "",
    queryType: "auto",
    customerOrders: [],
    deliveries: [],
    productionOrders: [],
    productionInstructions: [],
    qcInspections: [],
    ngRecords: [],
    ncpRecords: [],
    materialLots: [],
    mixingInstructions: [],
  };

  const co = (d.customerOrders ?? []) as Record<string, unknown>[];
  const del = (d.deliveries ?? []) as Record<string, unknown>[];
  const po = (d.productionOrders ?? []) as Record<string, unknown>[];
  const pi = (d.productionInstructions ?? []) as Record<string, unknown>[];
  const qc = (d.qcInspections ?? []) as Record<string, unknown>[];
  const ng = (d.ngRecords ?? []) as Record<string, unknown>[];
  const ncp = (d.ncpRecords ?? []) as Record<string, unknown>[];
  const ml = (d.materialLots ?? []) as Record<string, unknown>[];
  const mi = (d.mixingInstructions ?? []) as Record<string, unknown>[];

  const totalResults = co.length + del.length + po.length + pi.length + qc.length + ng.length + ncp.length + ml.length + mi.length;

  return (
    <div className="p-6 space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Truy xuất nguồn gốc</h1>
        <p className="text-sm text-muted-foreground">Tra cứu theo số lô, mã đơn hàng, mã chỉ thị sản xuất, v.v.</p>
      </div>

      {/* Search bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3 items-center">
            <Input
              className="flex-1 text-base"
              placeholder="Nhập số lô, mã đơn hàng, mã chỉ thị, số NCP... rồi nhấn Tìm kiếm"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            />
            <Button onClick={handleSearch} disabled={isFetching || !query.trim()}>
              <Search className="h-4 w-4 mr-2" />
              {isFetching ? "Đang tìm..." : "Tìm kiếm"}
            </Button>
          </div>
          {searchTerm && (
            <p className="text-sm text-muted-foreground mt-2">
              Kết quả cho: <span className="font-medium text-foreground">"{searchTerm}"</span> — {totalResults} bản ghi liên quan
            </p>
          )}
        </CardContent>
      </Card>

      {/* Results */}
      {searchTerm && (
        <Tabs defaultValue="orders">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="orders">
              <ClipboardList className="h-4 w-4 mr-1" />
              Đơn hàng KH
              <SectionBadge count={co.length} />
            </TabsTrigger>
            <TabsTrigger value="deliveries">
              <Truck className="h-4 w-4 mr-1" />
              Giao hàng
              <SectionBadge count={del.length} />
            </TabsTrigger>
            <TabsTrigger value="production">
              <Package className="h-4 w-4 mr-1" />
              Lệnh SX
              <SectionBadge count={po.length} />
            </TabsTrigger>
            <TabsTrigger value="instructions">
              <ClipboardList className="h-4 w-4 mr-1" />
              Chỉ thị SX
              <SectionBadge count={pi.length} />
            </TabsTrigger>
            <TabsTrigger value="mixing">
              <FlaskConical className="h-4 w-4 mr-1" />
              Trộn liệu
              <SectionBadge count={mi.length} />
            </TabsTrigger>
            <TabsTrigger value="lots">
              <Package className="h-4 w-4 mr-1" />
              Lô vật liệu
              <SectionBadge count={ml.length} />
            </TabsTrigger>
            <TabsTrigger value="qc">
              <ClipboardList className="h-4 w-4 mr-1" />
              QC
              <SectionBadge count={qc.length} />
            </TabsTrigger>
            <TabsTrigger value="ng">
              <XCircle className="h-4 w-4 mr-1" />
              NG
              <SectionBadge count={ng.length} />
            </TabsTrigger>
            <TabsTrigger value="ncp">
              <PackageX className="h-4 w-4 mr-1" />
              NCP
              <SectionBadge count={ncp.length} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="orders">
            <Card>
              <CardHeader><CardTitle className="text-base">Đơn hàng khách hàng</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Số PO</TableHead>
                      <TableHead>Số đơn KH</TableHead>
                      <TableHead>Ngày đặt</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {co.length === 0 ? <EmptyRow cols={4} /> : co.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.poNumber ?? "—")}</TableCell>
                        <TableCell className="font-mono">{String(r.customerOrderNo ?? "—")}</TableCell>
                        <TableCell>{String(r.orderDate ?? r.createdAt ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="deliveries">
            <Card>
              <CardHeader><CardTitle className="text-base">Giao hàng</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã giao hàng</TableHead>
                      <TableHead>Số lượng</TableHead>
                      <TableHead>Ngày giao</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {del.length === 0 ? <EmptyRow cols={4} /> : del.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.code ?? "—")}</TableCell>
                        <TableCell>{String(r.quantity ?? "—")}</TableCell>
                        <TableCell>{String(r.deliveryDate ?? r.createdAt ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="production">
            <Card>
              <CardHeader><CardTitle className="text-base">Lệnh sản xuất</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã lệnh SX</TableHead>
                      <TableHead>SL mục tiêu</TableHead>
                      <TableHead>SL OK</TableHead>
                      <TableHead>SL NG</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {po.length === 0 ? <EmptyRow cols={5} /> : po.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono font-medium">{String(r.code ?? "—")}</TableCell>
                        <TableCell>{String(r.targetQty ?? "—")}</TableCell>
                        <TableCell className="text-green-700">{String(r.okQty ?? "—")}</TableCell>
                        <TableCell className="text-red-600">{String(r.ngQty ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="instructions">
            <Card>
              <CardHeader><CardTitle className="text-base">Chỉ thị sản xuất</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Số chỉ thị</TableHead>
                      <TableHead>Mã lệnh SX</TableHead>
                      <TableHead>Tên sản phẩm</TableHead>
                      <TableHead>Ca</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pi.length === 0 ? <EmptyRow cols={5} /> : pi.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.instructionNo ?? "—")}</TableCell>
                        <TableCell className="font-mono">{String(r.productionOrderNo ?? "—")}</TableCell>
                        <TableCell>{String(r.productName ?? "—")}</TableCell>
                        <TableCell>{String(r.shift ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mixing">
            <Card>
              <CardHeader><CardTitle className="text-base">Chỉ thị trộn liệu</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Số chỉ thị trộn</TableHead>
                      <TableHead>Chỉ thị SX liên quan</TableHead>
                      <TableHead>SL kế hoạch</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mi.length === 0 ? <EmptyRow cols={3} /> : mi.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.mixingInstructionNo ?? "—")}</TableCell>
                        <TableCell className="font-mono">{String(r.productionInstructionNo ?? "—")}</TableCell>
                        <TableCell>{String(r.plannedQty ?? "—")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="lots">
            <Card>
              <CardHeader><CardTitle className="text-base">Lô vật liệu</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Số lô</TableHead>
                      <TableHead>Số lượng</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Ngày nhập</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ml.length === 0 ? <EmptyRow cols={4} /> : ml.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono font-medium">{String(r.lotNo ?? "—")}</TableCell>
                        <TableCell>{String(r.quantity ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                        <TableCell>{String(r.receivedDate ?? r.createdAt ?? "—")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="qc">
            <Card>
              <CardHeader><CardTitle className="text-base">Kiểm tra QC</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã lệnh SX</TableHead>
                      <TableHead>Người kiểm tra</TableHead>
                      <TableHead>Ngoại quan</TableHead>
                      <TableHead>Kích thước</TableHead>
                      <TableHead>Ngày kiểm</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {qc.length === 0 ? <EmptyRow cols={5} /> : qc.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.productionOrderNo ?? "—")}</TableCell>
                        <TableCell>{String(r.inspector ?? "—")}</TableCell>
                        <TableCell>
                          <Badge className={r.visualResult === "ok" ? "bg-green-100 text-green-700" : r.visualResult === "ng" ? "bg-red-100 text-red-700" : ""} variant="outline">
                            {String(r.visualResult ?? "—")}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={r.dimensionResult === "ok" ? "bg-green-100 text-green-700" : r.dimensionResult === "ng" ? "bg-red-100 text-red-700" : ""} variant="outline">
                            {String(r.dimensionResult ?? "—")}
                          </Badge>
                        </TableCell>
                        <TableCell>{String(r.inspectedAt ?? r.createdAt ?? "—")}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ng">
            <Card>
              <CardHeader><CardTitle className="text-base">Hồ sơ NG</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã lệnh SX</TableHead>
                      <TableHead>Số lô vật liệu</TableHead>
                      <TableHead>Loại NG</TableHead>
                      <TableHead>SL NG</TableHead>
                      <TableHead>Trạng thái</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ng.length === 0 ? <EmptyRow cols={5} /> : ng.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.productionOrderNo ?? "—")}</TableCell>
                        <TableCell className="font-mono">{String(r.materialLot ?? "—")}</TableCell>
                        <TableCell>{String(r.ngType ?? "—")}</TableCell>
                        <TableCell className="text-red-600 font-medium">{String(r.ngQty ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="ncp">
            <Card>
              <CardHeader><CardTitle className="text-base">Sản phẩm không phù hợp (NCP)</CardTitle></CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Số NCP</TableHead>
                      <TableHead>Số lô</TableHead>
                      <TableHead>Khiếu nại LQ</TableHead>
                      <TableHead>SL</TableHead>
                      <TableHead>Trạng thái</TableHead>
                      <TableHead>Chặn GH</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ncp.length === 0 ? <EmptyRow cols={6} /> : ncp.map((r, i) => (
                      <TableRow key={i}>
                        <TableCell className="font-mono">{String(r.ncpNo ?? "—")}</TableCell>
                        <TableCell className="font-mono">{String(r.lotNo ?? "—")}</TableCell>
                        <TableCell className="font-mono text-xs">{String(r.relatedComplaintNo ?? "—")}</TableCell>
                        <TableCell>{String(r.quantity ?? "—")}</TableCell>
                        <TableCell><Badge variant="outline">{String(r.status ?? "—")}</Badge></TableCell>
                        <TableCell>
                          {r.deliveryBlocked ?
                            <Badge className="bg-red-100 text-red-700">Bị chặn</Badge> :
                            <Badge className="bg-green-100 text-green-700">Cho phép</Badge>
                          }
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {!searchTerm && (
        <Card>
          <CardContent className="py-12 text-center">
            <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <p className="text-muted-foreground">Nhập từ khóa để bắt đầu tra cứu</p>
            <p className="text-sm text-muted-foreground mt-1">Ví dụ: LOT-2604-01, CC-2026-001, NCP-2026-001, lệnh sản xuất...</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
