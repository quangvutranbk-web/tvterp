import crypto from "node:crypto";
import * as XLSX from "xlsx";
import {
  db,
  usersTable,
  customersTable,
  materialsTable,
  moldsTable,
  productsTable,
  machinesTable,
  workersTable,
  customerOrdersTable,
  productionOrdersTable,
  deliveriesTable,
  receivablesTable,
  machineRuntimeTable,
  suppliersTable,
  purchaseOrdersTable,
  purchaseOrderItemsTable,
  qualityInspectionsTable,
  defectsTable,
  maintenanceLogsTable,
  labelTemplatesTable,
  labelRecordsTable,
} from "@workspace/db";
import { sql } from "drizzle-orm";

function makePasswordHash(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export async function seedIfEmpty(): Promise<void> {
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(usersTable);
  if (count > 0) return;

  await db.insert(usersTable).values([
    {
      username: "admin",
      passwordHash: makePasswordHash("admin123"),
      fullName: "Quản trị viên",
      role: "admin",
    },
  ]);

  const customers = await db
    .insert(customersTable)
    .values([
      { code: "KH001", name: "Công ty TNHH Điện tử Minh Anh", contact: "Nguyễn Văn A", phone: "0901234567", email: "minhanh@example.vn", address: "KCN Tân Bình, TP.HCM" },
      { code: "KH002", name: "Công ty CP Nhựa Hoàng Long", contact: "Trần Thị B", phone: "0912345678", email: "hoanglong@example.vn", address: "KCN Biên Hòa, Đồng Nai" },
      { code: "KH003", name: "Công ty TNHH Sản xuất Đại Phát", contact: "Lê Văn C", phone: "0923456789", email: "daiphat@example.vn", address: "KCN VSIP, Bình Dương" },
      { code: "KH004", name: "Tập đoàn Vinacom", contact: "Phạm Thị D", phone: "0934567890", email: "vinacom@example.vn", address: "Quận 7, TP.HCM" },
    ])
    .returning();

  const materials = await db
    .insert(materialsTable)
    .values([
      { code: "NL001", name: "Nhựa ABS", unit: "kg", stockQty: "1250.5", unitPrice: "45000", reorderLevel: "500" },
      { code: "NL002", name: "Nhựa PP", unit: "kg", stockQty: "850", unitPrice: "38000", reorderLevel: "300" },
      { code: "NL003", name: "Nhựa PE", unit: "kg", stockQty: "320", unitPrice: "42000", reorderLevel: "400" },
      { code: "NL004", name: "Nhựa PC", unit: "kg", stockQty: "175.2", unitPrice: "85000", reorderLevel: "200" },
      { code: "NL005", name: "Hạt màu đen", unit: "kg", stockQty: "60", unitPrice: "120000", reorderLevel: "20" },
      { code: "NL006", name: "Hạt màu trắng", unit: "kg", stockQty: "85", unitPrice: "115000", reorderLevel: "20" },
    ])
    .returning();

  const molds = await db
    .insert(moldsTable)
    .values([
      { code: "K001", name: "Khuôn nắp chai 500ml", cavities: 4, status: "available", shotsCount: 24500, maxShots: 200000, location: "Kệ A1" },
      { code: "K002", name: "Khuôn vỏ điện thoại", cavities: 2, status: "in_use", shotsCount: 8900, maxShots: 100000, location: "Máy 160T" },
      { code: "K003", name: "Khuôn hộp đựng cơm", cavities: 1, status: "available", shotsCount: 45200, maxShots: 150000, location: "Kệ A2" },
      { code: "K004", name: "Khuôn linh kiện ô tô", cavities: 1, status: "in_use", shotsCount: 12300, maxShots: 80000, location: "Máy 260T" },
      { code: "K005", name: "Khuôn cốc nhựa", cavities: 8, status: "maintenance", shotsCount: 78000, maxShots: 100000, location: "Xưởng bảo trì" },
    ])
    .returning();

  const products = await db
    .insert(productsTable)
    .values([
      { sku: "SP001", name: "Nắp chai PP 500ml", unit: "cái", cycleTimeSec: 18, cavities: 4, unitPrice: "1200", moldId: molds[0].id, bom: [{ materialId: materials[1].id, quantity: 0.012 }, { materialId: materials[5].id, quantity: 0.0005 }], stockQty: 12500 },
      { sku: "SP002", name: "Vỏ điện thoại ABS", unit: "cái", cycleTimeSec: 35, cavities: 2, unitPrice: "8500", moldId: molds[1].id, bom: [{ materialId: materials[0].id, quantity: 0.045 }, { materialId: materials[4].id, quantity: 0.001 }], stockQty: 3400 },
      { sku: "SP003", name: "Hộp cơm PP", unit: "cái", cycleTimeSec: 22, cavities: 1, unitPrice: "4500", moldId: molds[2].id, bom: [{ materialId: materials[1].id, quantity: 0.085 }], stockQty: 8200 },
      { sku: "SP004", name: "Linh kiện ô tô PC", unit: "cái", cycleTimeSec: 45, cavities: 1, unitPrice: "25000", moldId: molds[3].id, bom: [{ materialId: materials[3].id, quantity: 0.18 }, { materialId: materials[4].id, quantity: 0.002 }], stockQty: 850 },
      { sku: "SP005", name: "Cốc nhựa PE", unit: "cái", cycleTimeSec: 12, cavities: 8, unitPrice: "800", moldId: molds[4].id, bom: [{ materialId: materials[2].id, quantity: 0.008 }], stockQty: 18500 },
    ])
    .returning();

  const machines = await db
    .insert(machinesTable)
    .values([
      { code: "M160-01", name: "Máy ép 160T - Số 1", tonnage: 160, status: "running", location: "Xưởng A - Khu 1" },
      { code: "M160-02", name: "Máy ép 160T - Số 2", tonnage: 160, status: "idle", location: "Xưởng A - Khu 1" },
      { code: "M160-03", name: "Máy ép 160T - Số 3", tonnage: 160, status: "maintenance", location: "Xưởng A - Khu 2" },
      { code: "M260-01", name: "Máy ép 260T - Số 1", tonnage: 260, status: "running", location: "Xưởng B - Khu 1" },
      { code: "M260-02", name: "Máy ép 260T - Số 2", tonnage: 260, status: "idle", location: "Xưởng B - Khu 1" },
    ])
    .returning();

  const workers = await db
    .insert(workersTable)
    .values([
      { code: "CN001", fullName: "Nguyễn Văn Hùng", shift: "A", role: "operator", phone: "0901111111", active: true },
      { code: "CN002", fullName: "Trần Thị Lan", shift: "A", role: "operator", phone: "0902222222", active: true },
      { code: "CN003", fullName: "Lê Văn Phúc", shift: "B", role: "operator", phone: "0903333333", active: true },
      { code: "CN004", fullName: "Phạm Thị Mai", shift: "B", role: "operator", phone: "0904444444", active: true },
      { code: "CN005", fullName: "Hoàng Văn Tuấn", shift: "C", role: "supervisor", phone: "0905555555", active: true },
      { code: "CN006", fullName: "Vũ Thị Hồng", shift: "A", role: "qc", phone: "0906666666", active: true },
    ])
    .returning();

  const now = new Date();
  const day = (n: number) => new Date(now.getTime() + n * 86400000);

  const customerOrders = await db
    .insert(customerOrdersTable)
    .values([
      {
        poNumber: "PO-2026-0001",
        customerId: customers[0].id,
        orderDate: day(-7),
        dueDate: day(7),
        status: "in_progress",
        totalAmount: "85000000",
        notes: "Giao trước ngày 7",
        items: [{ productId: products[1].id, quantity: 10000, unitPrice: 8500 }],
      },
      {
        poNumber: "PO-2026-0002",
        customerId: customers[1].id,
        orderDate: day(-5),
        dueDate: day(10),
        status: "new",
        totalAmount: "60000000",
        items: [{ productId: products[0].id, quantity: 50000, unitPrice: 1200 }],
      },
      {
        poNumber: "PO-2026-0003",
        customerId: customers[2].id,
        orderDate: day(-15),
        dueDate: day(-2),
        status: "completed",
        totalAmount: "125000000",
        items: [{ productId: products[3].id, quantity: 5000, unitPrice: 25000 }],
      },
      {
        poNumber: "PO-2026-0004",
        customerId: customers[3].id,
        orderDate: day(-2),
        dueDate: day(20),
        status: "in_progress",
        totalAmount: "36000000",
        items: [{ productId: products[2].id, quantity: 8000, unitPrice: 4500 }],
      },
      {
        poNumber: "PO-2026-0005",
        customerId: customers[0].id,
        orderDate: day(-1),
        dueDate: day(15),
        status: "new",
        totalAmount: "20000000",
        items: [{ productId: products[4].id, quantity: 25000, unitPrice: 800 }],
      },
    ])
    .returning();

  const productionOrders = await db
    .insert(productionOrdersTable)
    .values([
      {
        code: "LSX-2026-0001",
        customerOrderId: customerOrders[0].id,
        productId: products[1].id,
        machineId: machines[0].id,
        moldId: molds[1].id,
        workerId: workers[0].id,
        plannedQty: 10000,
        okQty: 4250,
        ngQty: 180,
        status: "running",
        plannedStart: day(-3),
        plannedEnd: day(4),
      },
      {
        code: "LSX-2026-0002",
        customerOrderId: customerOrders[1].id,
        productId: products[0].id,
        machineId: machines[1].id,
        moldId: molds[0].id,
        workerId: workers[1].id,
        plannedQty: 50000,
        okQty: 0,
        ngQty: 0,
        status: "released",
        plannedStart: day(1),
        plannedEnd: day(8),
      },
      {
        code: "LSX-2026-0003",
        customerOrderId: customerOrders[3].id,
        productId: products[2].id,
        machineId: machines[3].id,
        moldId: molds[3].id,
        workerId: workers[2].id,
        plannedQty: 8000,
        okQty: 2100,
        ngQty: 95,
        status: "running",
        plannedStart: day(-2),
        plannedEnd: day(6),
      },
      {
        code: "LSX-2026-0004",
        customerOrderId: customerOrders[2].id,
        productId: products[3].id,
        machineId: machines[3].id,
        moldId: molds[3].id,
        workerId: workers[3].id,
        plannedQty: 5000,
        okQty: 5000,
        ngQty: 215,
        status: "completed",
        plannedStart: day(-12),
        plannedEnd: day(-2),
      },
      {
        code: "LSX-2026-0005",
        customerOrderId: customerOrders[4].id,
        productId: products[4].id,
        machineId: machines[4].id,
        moldId: molds[4].id,
        workerId: workers[3].id,
        plannedQty: 25000,
        okQty: 0,
        ngQty: 0,
        status: "released",
        plannedStart: day(2),
        plannedEnd: day(12),
      },
      {
        code: "LSX-2026-0006",
        customerOrderId: customerOrders[0].id,
        productId: products[1].id,
        machineId: null,
        moldId: null,
        workerId: null,
        plannedQty: 3000,
        okQty: 1200,
        ngQty: 50,
        status: "paused",
        plannedStart: day(-1),
        plannedEnd: day(5),
      },
    ])
    .returning();

  // Hook up runtimes for running machines
  await db.insert(machineRuntimeTable).values([
    {
      machineId: machines[0].id,
      currentProductionOrderId: productionOrders[0].id,
      okQty: 4250,
      ngQty: 180,
      status: "running",
      lastUpdate: now,
    },
    { machineId: machines[1].id, status: "idle", okQty: 0, ngQty: 0 },
    { machineId: machines[2].id, status: "maintenance", okQty: 0, ngQty: 0 },
    {
      machineId: machines[3].id,
      currentProductionOrderId: productionOrders[2].id,
      okQty: 2100,
      ngQty: 95,
      status: "running",
      lastUpdate: now,
    },
    { machineId: machines[4].id, status: "idle", okQty: 0, ngQty: 0 },
  ]);

  await db.insert(deliveriesTable).values([
    {
      code: "GH-2026-0001",
      customerOrderId: customerOrders[2].id,
      customerId: customers[2].id,
      productId: products[3].id,
      quantity: 5000,
      deliveryDate: day(-1),
      status: "delivered",
      carrier: "Vận tải Trường Phát",
      trackingCode: "TP-987654",
    },
    {
      code: "GH-2026-0002",
      customerOrderId: customerOrders[0].id,
      customerId: customers[0].id,
      productId: products[1].id,
      quantity: 4000,
      deliveryDate: day(2),
      status: "scheduled",
      carrier: "Giao Hàng Nhanh",
    },
    {
      code: "GH-2026-0003",
      customerOrderId: customerOrders[3].id,
      customerId: customers[3].id,
      productId: products[2].id,
      quantity: 2000,
      deliveryDate: day(5),
      status: "scheduled",
    },
  ]);

  await db.insert(receivablesTable).values([
    {
      invoiceNumber: "HD-2026-0001",
      customerOrderId: customerOrders[2].id,
      customerId: customers[2].id,
      amount: "125000000",
      paidAmount: "125000000",
      issueDate: day(-2),
      dueDate: day(28),
      status: "paid",
    },
    {
      invoiceNumber: "HD-2026-0002",
      customerOrderId: customerOrders[0].id,
      customerId: customers[0].id,
      amount: "85000000",
      paidAmount: "30000000",
      issueDate: day(-3),
      dueDate: day(15),
      status: "partial",
    },
    {
      invoiceNumber: "HD-2026-0003",
      customerOrderId: customerOrders[3].id,
      customerId: customers[3].id,
      amount: "36000000",
      paidAmount: "0",
      issueDate: day(-1),
      dueDate: day(20),
      status: "unpaid",
    },
    {
      invoiceNumber: "HD-2025-0099",
      customerOrderId: null,
      customerId: customers[1].id,
      amount: "42000000",
      paidAmount: "0",
      issueDate: day(-45),
      dueDate: day(-15),
      status: "overdue",
    },
  ]);

  // SUPPLIERS
  const suppliers = await db.insert(suppliersTable).values([
    { code: "NCC001", name: "Công ty TNHH Nguyên liệu Nhựa Việt", contact: "Nguyễn Thanh Tùng", phone: "0901111222", email: "viet-plastic@ncc.vn", address: "KCN Long Bình, Đồng Nai", taxCode: "0300123456", paymentTerms: "Net 30", creditLimit: "500000000", notes: "Nhà cung cấp hạt nhựa chính" },
    { code: "NCC002", name: "Công ty CP Hóa chất Minh Phú", contact: "Trần Minh Phú", phone: "0912222333", email: "minhphu@hh.vn", address: "Quận Bình Chánh, TP.HCM", taxCode: "0300234567", paymentTerms: "Net 15", creditLimit: "200000000", notes: "Phụ liệu và màu sắc" },
    { code: "NCC003", name: "Tập đoàn Polymers Asia", contact: "Lê Văn Thành", phone: "0923333444", email: "polymers-asia@pa.com", address: "KCN VSIP II, Bình Dương", taxCode: "0300345678", paymentTerms: "Net 45", creditLimit: "1000000000", notes: "Hạt nhựa PP, PE, ABS nhập khẩu" },
    { code: "NCC004", name: "Công ty TNHH Phụ tùng máy Đức Thịnh", contact: "Phạm Đức Thịnh", phone: "0934444555", email: "ducthinh@pm.vn", address: "Quận Tân Bình, TP.HCM", taxCode: "0300456789", paymentTerms: "Net 30", creditLimit: "300000000", notes: "Phụ tùng máy ép, khuôn" },
  ]).returning();

  // PURCHASE ORDERS
  const po1 = await db.insert(purchaseOrdersTable).values({
    code: "PO-2026-0001",
    supplierId: suppliers[0].id,
    status: "confirmed",
    orderDate: day(-10),
    expectedDate: day(5),
    totalAmount: "125000000",
    notes: "Đặt hàng hạt nhựa PP tháng 5",
    approvedBy: "admin",
  }).returning();
  await db.insert(purchaseOrderItemsTable).values([
    { purchaseOrderId: po1[0].id, materialId: materials[0].id, quantity: "2000", unitPrice: "45000", receivedQty: "0" },
    { purchaseOrderId: po1[0].id, materialId: materials[1].id, quantity: "500", unitPrice: "70000", receivedQty: "0" },
  ]);

  const po2 = await db.insert(purchaseOrdersTable).values({
    code: "PO-2026-0002",
    supplierId: suppliers[2].id,
    status: "received",
    orderDate: day(-30),
    expectedDate: day(-15),
    totalAmount: "86000000",
    notes: "Đặt hàng nhựa ABS cao cấp",
    approvedBy: "admin",
  }).returning();
  await db.insert(purchaseOrderItemsTable).values([
    { purchaseOrderId: po2[0].id, materialId: materials[2].id, quantity: "800", unitPrice: "85000", receivedQty: "800" },
    { purchaseOrderId: po2[0].id, materialId: materials[3].id, quantity: "200", unitPrice: "55000", receivedQty: "200" },
  ]);

  const po3 = await db.insert(purchaseOrdersTable).values({
    code: "PO-2026-0003",
    supplierId: suppliers[1].id,
    status: "draft",
    orderDate: day(-2),
    expectedDate: day(15),
    totalAmount: "18750000",
    notes: "Mua màu và phụ gia",
  }).returning();
  await db.insert(purchaseOrderItemsTable).values([
    { purchaseOrderId: po3[0].id, materialId: materials[4].id, quantity: "150", unitPrice: "125000", receivedQty: "0" },
  ]);

  // QUALITY INSPECTIONS
  const qi1 = await db.insert(qualityInspectionsTable).values({
    code: "QC-2026-0001",
    type: "in_process",
    productionOrderId: productionOrders[0].id,
    productId: products[0].id,
    inspectorId: workers[0].id,
    inspectedQty: 500,
    passedQty: 488,
    failedQty: 12,
    status: "approved",
    notes: "Kiểm tra giữa ca sáng",
    inspectedAt: day(-5),
  }).returning();
  await db.insert(defectsTable).values([
    { inspectionId: qi1[0].id, defectType: "Bavia", quantity: 7, severity: "minor", description: "Bavia nhỏ ở rãnh cắt", actionTaken: "Điều chỉnh áp suất phun" },
    { inspectionId: qi1[0].id, defectType: "Lõm", quantity: 5, severity: "major", description: "Vết lõm mặt A", actionTaken: "Kiểm tra nhiệt độ khuôn" },
  ]);

  const qi2 = await db.insert(qualityInspectionsTable).values({
    code: "QC-2026-0002",
    type: "final",
    productionOrderId: productionOrders[1].id,
    productId: products[1].id,
    inspectorId: workers[1].id,
    inspectedQty: 800,
    passedQty: 792,
    failedQty: 8,
    status: "approved",
    notes: "Kiểm tra cuối lô",
    inspectedAt: day(-2),
  }).returning();
  await db.insert(defectsTable).values([
    { inspectionId: qi2[0].id, defectType: "Màu không đều", quantity: 5, severity: "minor", description: "Đốm màu trên bề mặt", actionTaken: "Điều chỉnh tỷ lệ masterbatch" },
    { inspectionId: qi2[0].id, defectType: "Nứt", quantity: 3, severity: "critical", description: "Nứt tế vi gần điểm phun", actionTaken: "Tăng nhiệt độ nhựa lên 5°C" },
  ]);

  const qi3 = await db.insert(qualityInspectionsTable).values({
    code: "QC-2026-0003",
    type: "incoming",
    productionOrderId: null,
    productId: null,
    inspectorId: workers[2].id,
    inspectedQty: 200,
    passedQty: 198,
    failedQty: 2,
    status: "pending",
    notes: "Kiểm tra nguyên liệu đầu vào lô PO-2026-0002",
    inspectedAt: null,
  }).returning();

  // MAINTENANCE LOGS
  await db.insert(maintenanceLogsTable).values([
    {
      machineId: machines[0].id,
      moldId: null,
      type: "preventive",
      title: "Bảo dưỡng định kỳ máy M160-01",
      description: "Thay dầu thủy lực, kiểm tra điện trở gia nhiệt, vệ sinh bộ phận kẹp khuôn",
      performedBy: "Kỹ thuật Nguyễn Văn Hùng",
      downtimeHours: 4,
      status: "completed",
      scheduledDate: day(-15),
      completedDate: day(-14),
    },
    {
      machineId: machines[1].id,
      moldId: null,
      type: "breakdown",
      title: "Sửa chữa sự cố bơm thủy lực M260-01",
      description: "Bơm thủy lực bị rỉ dầu, cần thay seal và kiểm tra áp suất",
      performedBy: "Kỹ thuật Trần Thành Đạt",
      downtimeHours: 8,
      status: "completed",
      scheduledDate: day(-7),
      completedDate: day(-6),
    },
    {
      machineId: null,
      moldId: molds[0].id,
      type: "preventive",
      title: "Bảo dưỡng khuôn KH001 - Nắp hộp",
      description: "Đánh bóng mặt khuôn, kiểm tra hệ thống làm mát, thay chốt lói",
      performedBy: "Kỹ thuật Lê Quang Sáng",
      downtimeHours: 6,
      status: "completed",
      scheduledDate: day(-20),
      completedDate: day(-19),
    },
    {
      machineId: machines[2].id,
      moldId: null,
      type: "preventive",
      title: "Bảo dưỡng định kỳ máy M450-01",
      description: "Kiểm tra toàn bộ hệ thống điện, thủy lực, cơ khí",
      performedBy: "Kỹ thuật Nguyễn Văn Hùng",
      downtimeHours: 6,
      status: "open",
      scheduledDate: day(5),
      completedDate: null,
    },
    {
      machineId: null,
      moldId: molds[2].id,
      type: "breakdown",
      title: "Khắc phục nứt lõi khuôn KH003",
      description: "Lõi khuôn bị nứt ở vị trí cavity 2, cần hàn đắp và gia công lại",
      performedBy: "",
      downtimeHours: 0,
      status: "open",
      scheduledDate: day(2),
      completedDate: null,
    },
  ]);
}

export async function seedLabelTemplates(): Promise<void> {
  const existing = await db.select().from(labelTemplatesTable).limit(1);
  if (existing.length > 0) return;

  const wb = XLSX.utils.book_new();
  const wsData = [
    ["Mã SP", "Tên SP", "SL", "Thùng", "Tổng thùng", "Ngày SX", "LSX"],
    ["#productCode", "#productName", "#quantity", "#boxNumber", "#totalBoxes", "#date", "#productionOrder"],
  ];
  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws["!cols"] = [{ wch: 14 }, { wch: 24 }, { wch: 8 }, { wch: 8 }, { wch: 10 }, { wch: 12 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws, "Tem mẫu");
  const fileData = XLSX.write(wb, { type: "base64", bookType: "xlsx" }) as string;

  const mapping = JSON.stringify([
    { cell: "A2", variable: "#productCode" },
    { cell: "B2", variable: "#productName" },
    { cell: "C2", variable: "#quantity" },
    { cell: "D2", variable: "#boxNumber" },
    { cell: "E2", variable: "#totalBoxes" },
    { cell: "F2", variable: "#date" },
    { cell: "G2", variable: "#productionOrder" },
  ]);

  await db.insert(labelTemplatesTable).values({
    name: "Mẫu tem chuẩn (7 trường)",
    fileData,
    mappingJson: mapping,
  });

  await db.insert(labelRecordsTable).values({
    productCode: "SP001-DEMO",
    productName: "Nắp hộp ABS đen (Demo)",
    quantity: 100,
    boxNumber: 1,
    totalBoxes: 10,
    productionOrder: "LSX-DEMO-001",
    lotNumber: "LOT-2026-001",
    customerName: "Toyota Vietnam",
    qrCode: "DEMO-" + crypto.randomBytes(8).toString("hex"),
  });
}
