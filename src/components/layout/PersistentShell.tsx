"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  ChevronLeft,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  ReceiptText,
  RotateCcw,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Store,
  Sun,
  Truck,
  Users,
  X,
} from "lucide-react";
import { usePos } from "@/context/PosContext";
import { canAccessNav, NAV_ITEMS, NavKey, ROLE_LABELS } from "@/lib/permissions";
import { cn } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

const NAV_ICONS: Record<NavKey, React.ReactNode> = {
  dashboard: <LayoutDashboard className="h-4 w-4 shrink-0" />,
  pos: <ShoppingCart className="h-4 w-4 shrink-0" />,
  transaksi: <ReceiptText className="h-4 w-4 shrink-0" />,
  produk: <Package className="h-4 w-4 shrink-0" />,
  kategori: <FolderTree className="h-4 w-4 shrink-0" />,
  stok: <Boxes className="h-4 w-4 shrink-0" />,
  pembelian: <ShoppingBag className="h-4 w-4 shrink-0" />,
  supplier: <Truck className="h-4 w-4 shrink-0" />,
  laporan: <BarChart3 className="h-4 w-4 shrink-0" />,
  pengguna: <Users className="h-4 w-4 shrink-0" />,
  pengaturan: <Settings className="h-4 w-4 shrink-0" />,
};

export function PersistentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isHydrated,
    currentUser,
    users,
    products,
    settings,
    theme,
    toggleTheme,
    loginAsUser,
    logout,
    resetDemoData,
  } = usePos();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNav = useMemo(
    () =>
      NAV_ITEMS.find(
        (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
      ),
    [pathname]
  );

  const lowStockCount = useMemo(
    () => products.filter((p) => p.isActive && p.stock <= p.minimumStock).length,
    [products]
  );

  const allowedNavs = useMemo(
    () =>
      currentUser
        ? NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role))
        : [],
    [currentUser]
  );

  const bottomTabs = useMemo(() => {
    const preferredKeys: NavKey[] =
      currentUser?.role === "kasir"
        ? ["dashboard", "pos", "transaksi"]
        : currentUser?.role === "staff"
        ? ["dashboard", "produk", "stok", "pembelian"]
        : ["dashboard", "pos", "produk", "stok"];
    return allowedNavs.filter((n) => preferredKeys.includes(n.key)).slice(0, 4);
  }, [allowedNavs, currentUser]);

  // Public routes (/ and /login) render without shell
  if (pathname === "/" || pathname === "/login" || !activeNav) {
    return <>{children}</>;
  }

  if (!isHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          Memuat aplikasi POS...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Sesi Belum Aktif</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Silakan masuk melalui halaman login demo untuk melanjutkan.
          </p>
          <Button className="mt-5 w-full" onClick={() => router.push("/login")}>
            Ke Halaman Login
          </Button>
        </div>
      </div>
    );
  }

  const hasAccess = canAccessNav(currentUser.role, activeNav.key);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4">
        <Link href="/dashboard" prefetch={true} className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Store className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{settings.storeName}</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">POS Minimarket</p>
            </div>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 lg:inline-flex cursor-pointer"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Navigasi utama">
        {allowedNavs.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.key}
              href={item.href}
              prefetch={true}
              onClick={() => setMobileOpen(false)}
              title={collapsed ? item.label : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-transform duration-75 active:scale-[0.98]",
                active
                  ? "bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 font-semibold"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white",
                collapsed && "justify-center px-2"
              )}
            >
              {NAV_ICONS[item.key]}
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
        {!collapsed && (
          <div className="rounded-lg bg-slate-50 dark:bg-slate-800 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
            Data tersimpan lokal di browser (simulasi frontend).
          </div>
        )}
        <button
          type="button"
          onClick={resetDemoData}
          title="Reset data simulasi"
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white cursor-pointer",
            collapsed && "justify-center px-2"
          )}
        >
          <RotateCcw className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Reset Data Demo</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full max-w-full overflow-x-clip bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "no-print hidden shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-[width] duration-150 lg:sticky lg:top-0 lg:block lg:h-dvh lg:self-start",
          collapsed ? "w-[72px]" : "w-60"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100 sm:text-lg">
                  {activeNav.label}
                </h1>
                <Badge variant="info" className="hidden sm:inline-flex">
                  Simulasi Lokal
                </Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {lowStockCount > 0 && (
              <Link
                href="/stok"
                prefetch={true}
                className="hidden items-center gap-1.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-950 md:inline-flex"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                <span>{lowStockCount} Stok Menipis</span>
              </Link>
            )}

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
              title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 cursor-pointer"
            >
              {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Quick Role Switcher for Demo */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="role-switch" className="sr-only">
                Ganti Role Demo
              </label>
              <select
                id="role-switch"
                value={currentUser.id}
                onChange={(e) => loginAsUser(e.target.value)}
                className="h-9 max-w-[125px] sm:max-w-none truncate rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 sm:px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:border-emerald-600 focus:outline-none"
              >
                {users
                  .filter((u) => u.isActive)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({ROLE_LABELS[u.role]})
                    </option>
                  ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/login");
              }}
              title="Keluar"
              aria-label="Keluar dari sesi demo"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white active:scale-95 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-6">
          {hasAccess ? (
            children
          ) : (
            <div className="mx-auto mt-12 max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Akses Dibatasi</h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Role <strong>{ROLE_LABELS[currentUser.role]}</strong> tidak memiliki izin untuk membuka halaman ini.
              </p>
              <Button className="mt-4" onClick={() => router.push("/dashboard")}>
                Kembali ke Dashboard
              </Button>
            </div>
          )}
        </main>

        {/* Native Mobile Bottom Tab Bar (< lg) */}
        <nav
          aria-label="Navigasi cepat mobile"
          className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-[env(safe-area-inset-bottom,0px)] lg:hidden"
        >
          <div
            className="mx-auto grid max-w-lg px-2 py-1"
            style={{
              gridTemplateColumns: `repeat(${bottomTabs.length + 1}, minmax(0, 1fr))`,
            }}
          >
            {bottomTabs.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  prefetch={true}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-transform duration-75 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600",
                    active
                      ? "text-emerald-700 dark:text-emerald-400 font-semibold"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-7 w-10 items-center justify-center rounded-full transition-colors",
                      active && "bg-emerald-50 dark:bg-emerald-950/70"
                    )}
                  >
                    {NAV_ICONS[item.key]}
                  </span>
                  <span className="truncate max-w-full">
                    {item.key === "pos" ? "Kasir" : item.key === "stok" ? "Stok" : item.label}
                  </span>
                </Link>
              );
            })}

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Buka semua menu"
              className="flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-transform duration-75 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer"
            >
              <span className="flex h-7 w-10 items-center justify-center rounded-full">
                <Menu className="h-4 w-4" />
              </span>
              <span>Menu</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
