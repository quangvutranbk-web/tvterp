import React from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Cpu,
  Activity,
  Box,
  ClipboardList,
  KanbanSquare,
  BarChartHorizontal,
  Users,
  Warehouse,
  Truck,
  CreditCard,
  QrCode,
  LogOut,
  Factory
} from "lucide-react";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const menuItems = [
  { href: "/", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/customer-orders", label: "Đơn hàng KH", icon: ShoppingCart },
  { href: "/products", label: "Sản phẩm & BOM", icon: Package },
  { href: "/materials", label: "Nguyên liệu", icon: Boxes },
  { href: "/machines", label: "Máy ép", icon: Cpu },
  { href: "/machines/realtime", label: "Giám sát realtime", icon: Activity },
  { href: "/molds", label: "Khuôn", icon: Box },
  { href: "/production-orders", label: "Lệnh sản xuất", icon: ClipboardList },
  { href: "/production-planning", label: "Kế hoạch (Kanban)", icon: KanbanSquare },
  { href: "/gantt", label: "Gantt Máy", icon: BarChartHorizontal },
  { href: "/workers", label: "Công nhân", icon: Users },
  { href: "/inventory", label: "Kho", icon: Warehouse },
  { href: "/deliveries", label: "Giao hàng", icon: Truck },
  { href: "/receivables", label: "Công nợ", icon: CreditCard },
  { href: "/barcode", label: "Mã vạch/QR", icon: QrCode },
];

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
    } catch (e) {
      toast({ title: "Lỗi", description: "Đăng xuất thất bại", variant: "destructive" });
    }
  };

  return (
    <div className="flex h-screen bg-secondary/30">
      <aside className="w-64 flex-shrink-0 flex flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border shadow-lg z-10">
        <div className="h-14 flex items-center px-4 font-bold text-lg border-b border-sidebar-border/50 text-sidebar-primary-foreground gap-2">
          <Factory className="h-6 w-6 text-primary" />
          <span>MES/ERP Nhà Máy</span>
        </div>
        <div className="flex-1 overflow-y-auto py-4 scrollbar-thin">
          <nav className="space-y-1 px-2">
            {menuItems.map((item) => {
              const isActive = location === item.href;
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors relative group overflow-hidden",
                    isActive
                      ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                      : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                  )}
                >
                  <Icon className={cn("h-5 w-5", isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/50 group-hover:text-sidebar-accent-foreground")} />
                  {item.label}
                  {isActive && (
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-md" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="p-4 border-t border-sidebar-border/50 bg-sidebar-accent/10">
          <div className="flex items-center justify-between">
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-medium truncate text-sidebar-foreground">{user.fullName}</span>
              <span className="text-xs text-sidebar-foreground/50 truncate">@{user.username} ({user.role})</span>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-sidebar-foreground/50 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent rounded-md transition-colors"
              title="Đăng xuất"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 flex items-center justify-between px-6 bg-card border-b border-border shadow-sm z-0">
          <h1 className="text-lg font-semibold text-foreground">
            {menuItems.find(i => i.href === location)?.label || "Trang chủ"}
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{new Date().toLocaleDateString('vi-VN')}</span>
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