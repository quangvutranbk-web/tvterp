import crypto from "node:crypto";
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
        targetQty: 10000,
        okQty: 4250,
        ngQty: 180,
        status: "running",
        startDate: day(-3),
        endDate: day(4),
      },
      {
        code: "LSX-2026-0002",
        customerOrderId: customerOrders[1].id,
        productId: products[0].id,
        machineId: machines[1].id,
        moldId: molds[0].id,
        workerId: workers[1].id,
        targetQty: 50000,
        okQty: 0,
        ngQty: 0,
        status: "pending",
        startDate: day(1),
        endDate: day(8),
      },
      {
        code: "LSX-2026-0003",
        customerOrderId: customerOrders[3].id,
        productId: products[2].id,
        machineId: machines[3].id,
        moldId: molds[3].id,
        workerId: workers[2].id,
        targetQty: 8000,
        okQty: 2100,
        ngQty: 95,
        status: "running",
        startDate: day(-2),
        endDate: day(6),
      },
      {
        code: "LSX-2026-0004",
        customerOrderId: customerOrders[2].id,
        productId: products[3].id,
        machineId: machines[3].id,
        moldId: molds[3].id,
        workerId: workers[3].id,
        targetQty: 5000,
        okQty: 5000,
        ngQty: 215,
        status: "completed",
        startDate: day(-12),
        endDate: day(-2),
      },
      {
        code: "LSX-2026-0005",
        customerOrderId: customerOrders[4].id,
        productId: products[4].id,
        machineId: machines[4].id,
        moldId: molds[4].id,
        workerId: workers[3].id,
        targetQty: 25000,
        okQty: 0,
        ngQty: 0,
        status: "pending",
        startDate: day(2),
        endDate: day(12),
      },
      {
        code: "LSX-2026-0006",
        customerOrderId: customerOrders[0].id,
        productId: products[1].id,
        machineId: null,
        moldId: null,
        workerId: null,
        targetQty: 3000,
        okQty: 1200,
        ngQty: 50,
        status: "paused",
        startDate: day(-1),
        endDate: day(5),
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
}
