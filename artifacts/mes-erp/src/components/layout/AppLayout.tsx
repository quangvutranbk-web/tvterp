import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, ShoppingCart, Package, Boxes, Cpu, Activity, Box,
  ClipboardList, KanbanSquare, BarChartHorizontal, Users, Warehouse,
  Truck, CreditCard, QrCode, LogOut, Factory, ChevronDown, ChevronRight,
  Building2, ShoppingBag, ClipboardCheck, Wrench, BarChart3, FileCheck2, ScanLine,
  Printer, FileSpreadsheet, ScanSearch, Recycle, PackageCheck, BarChart2,
  TrendingUp, DollarSign, Settings, ShieldCheck, History, UserCheck, Briefcase,
  Timer, Gauge, PackageX,
  AlertTriangle, ClipboardMinus, CalendarClock, GraduationCap,
  SearchCheck, XCircle, PieChart, BookMarked,
  MessageSquareWarning, Scan, ShieldAlert, FileCog, LayoutDashboard as LayoutDash2,
  ArrowRightLeft, Database, Ruler, FlaskConical, Tag, GitBranch,
} from "lucide-react";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

type MenuItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }> };
type MenuGroup = { label: string; icon: React.ComponentType<{ className?: string }>; items: MenuItem[] };
type NavEntry = { type: "item"; item: MenuItem } | { type: "group"; group: MenuGroup };

const navStructure: NavEntry[] = [
  { type: "item", item: { href: "/", label: "Tổng quan", icon: LayoutDashboard } },
  {
    type: "group", group: {
      label: "Dữ liệu gốc", icon: Database, items: [
        { href: "/master/company", label: "Thông tin công ty", icon: Building2 },
        { href: "/master/units", label: "Đơn vị tính", icon: Ruler },
        { href: "/master/ng-types", label: "Loại lỗi NG", icon: AlertTriangle },
        { href: "/master/material-types", label: "Loại vật liệu", icon: FlaskConical },
        { href: "/master/product-groups", label: "Nhóm sản phẩm", icon: Tag },
        { href: "/master/warehouses", label: "Kho hàng", icon: Warehouse },
        { href: "/master/product-versions", label: "Phiên bản SP", icon: GitBranch },
        { href: "/master/price-history", label: "Biến động giá KH", icon: DollarSign },
        { href: "/customers", label: "Khách hàng", icon: Users },
        { href: "/suppliers", label: "Nhà cung cấp", icon: Building2 },
        { href: "/products", label: "Sản phẩm & BOM", icon: Package },
        { href: "/materials", label: "Nguyên liệu", icon: Boxes },
        { href: "/machines", label: "Máy ép", icon: Cpu },
        { href: "/molds", label: "Khuôn", icon: Box },
        { href: "/workers", label: "Công nhân", icon: Users },
      ]
    }
  },
  {
    type: "group", group: {
      label: "CRM & Bán hàng", icon: ShoppingCart, items: [
        { href: "/customer-orders", label: "Đơn hàng KH", icon: ShoppingCart },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Mua hàng", icon: ShoppingBag, items: [
        { href: "/suppliers", label: "Nhà cung cấp", icon: Building2 },
        { href: "/purchase-orders", label: "Đơn đặt hàng (PO)", icon: ClipboardList },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Kho & Vật tư", icon: Warehouse, items: [
        { href: "/materials", label: "Nguyên liệu", icon: Boxes },
        { href: "/inventory", label: "Kho hàng", icon: Warehouse },
        { href: "/barcode", label: "Mã vạch / QR", icon: QrCode },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Sản xuất", icon: Factory, items: [
        { href: "/products", label: "Sản phẩm & BOM", icon: Package },
        { href: "/machines", label: "Máy ép", icon: Cpu },
        { href: "/molds", label: "Khuôn", icon: Box },
        { href: "/production-orders", label: "Lệnh sản xuất", icon: ClipboardList },
        { href: "/production-planning", label: "Kế hoạch (Kanban)", icon: KanbanSquare },
        { href: "/gantt", label: "Sơ đồ Gantt", icon: BarChartHorizontal },
        { href: "/machines/realtime", label: "Giám sát Realtime", icon: Activity },
        { href: "/cycle-time-master", label: "Quản lý CT chuẩn", icon: Timer },
        { href: "/capa-planning", label: "Tính CAPA máy", icon: Gauge },
        { href: "/scrap-materials", label: "Phế liệu & Tái chế", icon: PackageX },
        { href: "/productivity", label: "Năng suất sản xuất", icon: BarChart3 },
        { href: "/downtime", label: "Dừng máy & sự cố", icon: AlertTriangle },
        { href: "/equipment-assets", label: "Quản lý thiết bị QR", icon: QrCode },
        { href: "/material-lot-wms", label: "Tem QR vật liệu & WMS", icon: Boxes },
        { href: "/machine-kpi", label: "KPI & OEE máy", icon: Gauge },
        { href: "/plan-monitoring", label: "Giám sát tiến độ", icon: CalendarClock },
        { href: "/worker-skills", label: "Ma trận kỹ năng CN", icon: GraduationCap },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Chất lượng (QC)", icon: ClipboardCheck, items: [
        { href: "/quality-control", label: "Kiểm soát QC", icon: ClipboardCheck },
        { href: "/qc-inspection", label: "Kiểm tra 2h/lần", icon: SearchCheck },
        { href: "/ng-management", label: "Quản lý NG", icon: XCircle },
        { href: "/ng-dashboard", label: "Dashboard giảm NG", icon: PieChart },
        { href: "/countermeasures", label: "CSDL biện pháp KP", icon: BookMarked },
        { href: "/quality-dashboard", label: "Dashboard Chất lượng", icon: LayoutDash2 },
        { href: "/customer-complaints", label: "Khiếu nại khách hàng", icon: MessageSquareWarning },
        { href: "/non-conforming-products", label: "Sản phẩm KPH (NCP)", icon: ShieldAlert },
        { href: "/quality-capa", label: "CAPA / Báo cáo 8D", icon: FileCog },
        { href: "/traceability", label: "Truy xuất nguồn gốc", icon: Scan },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Bảo trì", icon: Wrench, items: [
        { href: "/maintenance", label: "Bảo trì máy & khuôn", icon: Wrench },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Logistics", icon: Truck, items: [
        { href: "/deliveries", label: "Giao hàng", icon: Truck },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Đổi trả hàng", icon: ArrowRightLeft, items: [
        { href: "/return-exchange", label: "Quản lý Đổi trả", icon: ArrowRightLeft },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Tài chính", icon: CreditCard, items: [
        { href: "/receivables", label: "Công nợ", icon: CreditCard },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Nhân sự (HRM)", icon: Users, items: [
        { href: "/workers", label: "Công nhân", icon: Users },
        { href: "/hr/departments", label: "Phòng ban", icon: Building2 },
        { href: "/hr/positions", label: "Chức vụ", icon: Briefcase },
        { href: "/hr/employees", label: "Nhân viên", icon: UserCheck },
        { href: "/hr/task-assignments", label: "Phân công CV", icon: ClipboardList },
      ]
    }
  },
  {
    type: "group", group: {
      label: "ISO & Biểu mẫu", icon: FileCheck2, items: [
        { href: "/iso-forms", label: "Quản lý biểu mẫu", icon: FileCheck2 },
        { href: "/iso-validate-search", label: "Kiểm tra hiệu lực QR", icon: ScanLine },
      ]
    }
  },
  {
    type: "group", group: {
      label: "QC & Tem nhãn", icon: Printer, items: [
        { href: "/label-printing", label: "In tem QC PASS", icon: Printer },
        { href: "/label-templates", label: "Cấu hình mẫu tem", icon: FileSpreadsheet },
        { href: "/label-scan", label: "Quét QR tem", icon: ScanSearch },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Vật tư & MRP", icon: BarChart2, items: [
        { href: "/material-receiving", label: "Nhập nguyên liệu", icon: PackageCheck },
        { href: "/mrp-planning", label: "Kế hoạch MRP", icon: BarChart2 },
        { href: "/recycling", label: "Tái chế nhựa", icon: Recycle },
      ]
    }
  },
  {
    type: "group", group: {
      label: "Tài chính & Chi phí", icon: TrendingUp, items: [
        { href: "/profit-loss", label: "Doanh thu & Lãi lỗ", icon: TrendingUp },
        { href: "/machine-loans", label: "Trả góp máy", icon: DollarSign },
        { href: "/cost-config", label: "Cấu hình chi phí", icon: Settings },
      ]
    }
  },
  { type: "item", item: { href: "/reports", label: "Báo cáo & Thống kê", icon: BarChart3 } },
  {
    type: "group", group: {
      label: "Quản lý hệ thống", icon: ShieldCheck, items: [
        { href: "/users", label: "Người dùng", icon: Users },
        { href: "/roles", label: "Vai trò & Quyền", icon: ShieldCheck },
        { href: "/audit-log", label: "Nhật ký hệ thống", icon: History },
      ]
    }
  },
];

function getAllItems(): MenuItem[] {
  return navStructure.flatMap((e) => e.type === "item" ? [e.item] : e.group.items);
}

function isGroupActive(group: MenuGroup, location: string) {
  return group.items.some((i) => location === i.href || location.startsWith(i.href + "/"));
}

function NavItem({ item, location }: { item: MenuItem; location: string }) {
  const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href + "/"));
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors relative group",
        isActive
          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
          : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      {isActive && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-white/60 rounded-r" />}
      <Icon className={cn("h-4 w-4 shrink-0", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}

function NavGroup({ group, location }: { group: MenuGroup; location: string }) {
  const active = isGroupActive(group, location);
  const [open, setOpen] = useState(active);
  const Icon = group.icon;
  return (
    <div>
      <button
        onClick={() => setOpen(!open)}
        className={cn(
          "w-full flex items-center gap-2.5 px-3 py-1.5 rounded-md text-sm font-semibold transition-colors mb-0.5",
          active ? "text-sidebar-primary-foreground bg-sidebar-primary/20" : "text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
        )}
      >
        <Icon className="h-4 w-4 shrink-0 text-sidebar-foreground/50" />
        <span className="flex-1 text-left truncate">{group.label}</span>
        {open ? <ChevronDown className="h-3.5 w-3.5 text-sidebar-foreground/40" /> : <ChevronRight className="h-3.5 w-3.5 text-sidebar-foreground/40" />}
      </button>
      {open && (
        <div className="ml-3 pl-2 border-l border-sidebar-border/40 space-y-0.5 mb-1">
          {group.items.map((item) => <NavItem key={item.href} item={item} location={location} />)}
        </div>
      )}
    </div>
  );
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetMe();
  const logout = useLogout();
  const { toast } = useToast();

  React.useEffect(() => {
    if (!isLoading && (isError || !user)) {
      setLocation("/login");
    }
  }, [isLoading, isError, user, setLocation]);

  if (isLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
      setLocation("/login");
    } catch {
      toast({ title: "Lỗi", description: "Đăng xuất thất bại", variant: "destructive" });
    }
  };

  const currentLabel = getAllItems().find((i) => location === i.href || (i.href !== "/" && location.startsWith(i.href + "/")))?.label || "Trang chủ";

  return (
    <div className="flex h-screen bg-secondary/30">
      <aside className="w-60 flex-shrink-0 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shadow-lg z-10">
        <div className="h-14 flex items-center px-3 font-bold text-base border-b border-sidebar-border/50 text-sidebar-primary-foreground gap-2.5 shrink-0">
          <img src="/tvt-logo.png" alt="TVT ERP" className="h-8 w-8 object-contain rounded shrink-0" />
          <span className="truncate tracking-tight">TVT ERP</span>
        </div>
        <div className="flex-1 overflow-y-auto py-2 px-2 space-y-0.5 scrollbar-thin">
          {navStructure.map((entry, i) =>
            entry.type === "item"
              ? <NavItem key={i} item={entry.item} location={location} />
              : <NavGroup key={i} group={entry.group} location={location} />
          )}
        </div>
        <div className="p-3 border-t border-sidebar-border/50 bg-sidebar-accent/10 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col overflow-hidden min-w-0">
              <span className="text-sm font-medium truncate text-sidebar-foreground">{user.fullName}</span>
              <span className="text-xs text-sidebar-foreground/50 truncate">@{user.username} · {user.role}</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-1.5 text-sidebar-foreground/50 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent rounded-md transition-colors shrink-0"
              title="Đăng xuất"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 flex items-center justify-between px-6 bg-card border-b border-border shadow-sm z-0 shrink-0">
          <h1 className="text-lg font-semibold text-foreground truncate">{currentLabel}</h1>
          <div className="flex items-center gap-4 shrink-0">
            <span className="text-sm text-muted-foreground">{new Date().toLocaleDateString("vi-VN", { weekday: "short", year: "numeric", month: "2-digit", day: "2-digit" })}</span>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          <div className="mx-auto w-full max-w-7xl">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
