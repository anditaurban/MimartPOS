"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  ReceiptText,
  ShoppingCart,
  TrendingUp,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { apiFetch } from "@/lib/api";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { StatCard } from "@/components/ui/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

type PeriodFilter = "today" | "7d" | "all";

export default function DashboardPage() {
  const { currentUser, sales, products } = usePos();
  const [period, setPeriod] = useState<PeriodFilter>("today");
  const [apiSummary, setApiSummary] = useState<{
    revenue: number;
    transactionCount: number;
    estimatedGrossProfit: number;
    lowStockCount: number;
  } | null>(null);
  const [apiChart, setApiChart] = useState<
    Array<{ date: string; transactions: number; revenue: number }>
  >([]);
  const [apiLowStock, setApiLowStock] = useState<
    Array<{ id: string; sku: string; name: string; stock: number; minimumStock: number }>
  >([]);

  const isManager = currentUser?.role === "owner" || currentUser?.role === "admin";
  const canViewLowStock = isManager || currentUser?.role === "staff";

  useEffect(() => {
    if (!currentUser) return;
    let active = true;

    async function fetchDashboard() {
      const tasks: Promise<void>[] = [];

      if (isManager) {
        const apiPeriod = period === "all" ? "30d" : period;
        const now = new Date();
        const to = now.toISOString().slice(0, 10);
        const fromDate = new Date(now);
        fromDate.setDate(fromDate.getDate() - 6);
        const from = fromDate.toISOString().slice(0, 10);

        tasks.push(
          apiFetch<{
            data: {
              revenue: number;
              transactionCount: number;
              estimatedGrossProfit: number;
              lowStockCount: number;
            };
          }>(`/dashboard/summary?period=${apiPeriod}`).then((res) => {
            if (active && res.data) setApiSummary(res.data);
          }),
          apiFetch<{
            data: Array<{ date: string; transactions: number; revenue: number }>;
          }>(`/dashboard/sales-chart?from=${from}&to=${to}`).then((res) => {
            if (active && Array.isArray(res.data)) setApiChart(res.data);
          })
        );
      }

      if (canViewLowStock) {
        tasks.push(
          apiFetch<{
            data: Array<{
              id: number | string;
              sku: string;
              name: string;
              stock: number;
              minimumStock: number;
            }>;
          }>("/dashboard/low-stock").then((res) => {
            if (active && Array.isArray(res.data)) {
              setApiLowStock(
                res.data.map((item) => ({
                  id: String(item.id),
                  sku: item.sku,
                  name: item.name,
                  stock: Number(item.stock),
                  minimumStock: Number(item.minimumStock),
                }))
              );
            }
          })
        );
      }

      await Promise.allSettled(tasks);
    }

    void fetchDashboard();
    return () => {
      active = false;
    };
  }, [currentUser, isManager, canViewLowStock, period]);

  const filteredSales = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 86_400_000;

    return sales.filter((s) => {
      if (s.status !== "completed") return false;
      const t = new Date(s.soldAt).getTime();
      if (period === "today") return t >= startOfToday;
      if (period === "7d") return t >= sevenDaysAgo;
      return true;
    });
  }, [sales, period]);

  const metrics = useMemo(() => {
    if (isManager && apiSummary) {
      return {
        omzet: apiSummary.revenue,
        txCount: apiSummary.transactionCount,
        grossProfit: apiSummary.estimatedGrossProfit,
      };
    }
    const omzet = filteredSales.reduce((acc, s) => acc + s.total, 0);
    const txCount = filteredSales.length;
    const grossProfit = filteredSales.reduce((acc, s) => {
      const cost = s.items.reduce((cAcc, item) => cAcc + item.costPrice * item.qty, 0);
      return acc + (s.total - cost);
    }, 0);
    return { omzet, txCount, grossProfit };
  }, [isManager, apiSummary, filteredSales]);

  const lowStockProducts = useMemo(() => {
    if (canViewLowStock && apiLowStock.length > 0) {
      return apiLowStock;
    }
    return products
      .filter((p) => p.isActive && p.stock <= p.minimumStock)
      .sort((a, b) => a.stock - b.stock);
  }, [canViewLowStock, apiLowStock, products]);

  const chartData = useMemo(() => {
    const days: Array<{ label: string; key: string; total: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(d);
      days.push({ label, key, total: 0 });
    }
    if (isManager && apiChart.length > 0) {
      apiChart.forEach((row) => {
        const key = row.date.slice(0, 10);
        const found = days.find((d) => d.key === key);
        if (found) found.total = Number(row.revenue ?? 0);
      });
    } else {
      sales
        .filter((s) => s.status === "completed")
        .forEach((s) => {
          const key = s.soldAt.slice(0, 10);
          const found = days.find((d) => d.key === key);
          if (found) found.total += s.total;
        });
    }
    const maxVal = Math.max(...days.map((d) => d.total), 100000);
    return { days, maxVal };
  }, [isManager, apiChart, sales]);

  const recentSales = sales.slice(0, 5);
  const periodLabel =
    period === "today" ? "Hari Ini" : period === "7d" ? "7 Hari Terakhir" : "Semua Periode";

  return (
    <AppShell title="Dashboard" navKey="dashboard">
      <div className="space-y-5">
        {/* Bento Header Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Ringkasan Operasional
            </p>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
              Selamat bertugas, <span className="font-semibold text-slate-900 dark:text-slate-100">{currentUser?.name}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
              {(
                [
                  { id: "today", label: "Hari Ini" },
                  { id: "7d", label: "7 Hari" },
                  { id: "all", label: "Semua" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPeriod(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    period === opt.id
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {currentUser?.role !== "staff" && (
              <Link href="/pos">
                <Button size="sm">
                  <ShoppingCart className="h-4 w-4" />
                  Buka Kasir (POS)
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Bento Row 1: 4 KPI Tiles */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={`Omzet (${periodLabel})`}
            value={formatRupiah(metrics.omzet)}
            subtext="Dari transaksi selesai"
            tone="success"
            icon={<Banknote className="h-5 w-5" />}
          />
          <StatCard
            label={`Transaksi (${periodLabel})`}
            value={String(metrics.txCount)}
            subtext="Struk penjualan berhasil"
            tone="neutral"
            icon={<ReceiptText className="h-5 w-5" />}
          />
          <StatCard
            label={`Est. Laba Kotor (${periodLabel})`}
            value={formatRupiah(metrics.grossProfit)}
            subtext="Penjualan bersih - harga modal"
            tone="success"
            icon={<TrendingUp className="h-5 w-5" />}
          />
          <StatCard
            label="Produk Stok Menipis"
            value={String(lowStockProducts.length)}
            subtext="Stok <= batas minimum"
            tone={lowStockProducts.length > 0 ? "warning" : "neutral"}
            icon={<AlertTriangle className="h-5 w-5" />}
          />
        </div>

        {/* Bento Row 2: Chart (8 col) + Low Stock (4 col) */}
        <div className="grid gap-4 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader
              title="Grafik Penjualan 7 Hari Terakhir"
              description="Total omzet harian dari transaksi selesai"
              action={
                currentUser?.role === "owner" || currentUser?.role === "admin" ? (
                  <Link href="/laporan" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                    Lihat Laporan Lengkap
                  </Link>
                ) : null
              }
            />
            <div className="p-4 sm:p-5">
              <div className="flex h-48 sm:h-52 items-end gap-1.5 sm:gap-3 pt-4">
                {chartData.days.map((d) => {
                  const pct = Math.max(6, Math.round((d.total / chartData.maxVal) * 100));
                  const compactVal =
                    d.total >= 1_000_000
                      ? `${(d.total / 1_000_000).toFixed(1)}jt`
                      : d.total >= 1_000
                      ? `${Math.round(d.total / 1_000)}rb`
                      : "0";
                  return (
                    <div key={d.key} className="flex min-w-0 flex-1 flex-col items-center gap-1.5 sm:gap-2">
                      <div className="text-[10px] sm:text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300 truncate max-w-full">
                        <span className="sm:hidden">{compactVal}</span>
                        <span className="hidden sm:inline">
                          {d.total > 0 ? formatRupiah(d.total).replace("Rp ", "") : "0"}
                        </span>
                      </div>
                      <div className="flex h-32 sm:h-36 w-full items-end justify-center rounded-xl bg-slate-50 dark:bg-slate-800/80 px-1 sm:px-1.5 border border-slate-100 dark:border-slate-800">
                        <div
                          className="w-full max-w-[40px] rounded-t-lg bg-emerald-600 dark:bg-emerald-500 transition-all"
                          style={{ height: `${d.total > 0 ? pct : 3}%` }}
                          title={`${d.label}: ${formatRupiah(d.total)}`}
                        />
                      </div>
                      <span className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader
              title="Peringatan Stok Minimum"
              description="Segera lakukan restock"
              action={
                <Link href="/stok" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
                  Kelola Stok
                </Link>
              }
            />
            <div className="p-4">
              {lowStockProducts.length === 0 ? (
                <EmptyState
                  title="Semua stok aman"
                  description="Tidak ada produk aktif di bawah stok minimum."
                />
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lowStockProducts.slice(0, 6).map((p) => (
                    <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{p.name}</p>
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {p.sku} · Min {p.minimumStock}
                        </p>
                      </div>
                      <Badge variant={p.stock === 0 ? "danger" : "warning"}>
                        Sisa {p.stock}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>
        </div>

        {/* Bento Row 3: Recent Transactions */}
        <Card>
          <CardHeader
            title="Transaksi Terbaru"
            description="5 transaksi penjualan terakhir di kasir"
            action={
              currentUser?.role !== "staff" ? (
                <Link
                  href="/transaksi"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  Semua Transaksi <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null
            }
          />
          {recentSales.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Belum ada transaksi"
                description="Transaksi yang diselesaikan dari layar POS akan muncul di sini."
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">No. Invoice</th>
                      <th className="px-5 py-3">Waktu</th>
                      <th className="px-5 py-3">Kasir</th>
                      <th className="px-5 py-3">Metode</th>
                      <th className="px-5 py-3 text-right">Total</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentSales.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {s.invoiceNumber}
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">{formatDateTime(s.soldAt)}</td>
                        <td className="px-5 py-3 text-slate-700 dark:text-slate-200">{s.cashierName}</td>
                        <td className="px-5 py-3 uppercase text-xs font-semibold tracking-wide text-slate-600 dark:text-slate-400">
                          {s.paymentMethod}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(s.total)}
                        </td>
                        <td className="px-5 py-3">
                          <Badge variant={s.status === "completed" ? "success" : "danger"}>
                            {s.status === "completed" ? "Selesai" : "Refund"}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {recentSales.map((s) => (
                  <div key={s.id} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {s.invoiceNumber}
                      </span>
                      <Badge variant={s.status === "completed" ? "success" : "danger"}>
                        {s.status === "completed" ? "Selesai" : "Refund"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{s.cashierName} · {s.paymentMethod.toUpperCase()}</span>
                      <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100 text-sm">
                        {formatRupiah(s.total)}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400">{formatDateTime(s.soldAt)}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
