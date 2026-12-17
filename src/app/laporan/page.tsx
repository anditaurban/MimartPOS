"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { apiFetch } from "@/lib/api";
import { formatRupiah } from "@/lib/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";

type Period = "today" | "7d" | "all";

export default function LaporanPage() {
  const { sales, products } = usePos();
  const [period, setPeriod] = useState<Period>("all");
  const [salesReport, setSalesReport] = useState<{
    transactionCount: number;
    netRevenue: number;
    estimatedGrossProfit: number;
    paymentBreakdown: Array<{ method: string; count: number; totalAmount: number }>;
  } | null>(null);
  const [productReports, setProductReports] = useState<
    Array<{ name: string; sku: string; qty: number; revenue: number }>
  >([]);
  const [inventoryReport, setInventoryReport] = useState<{
    totalInventoryValue: number;
    lowStockCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadReports() {
      const now = new Date();
      const to = now.toISOString().slice(0, 10);
      let query = "";
      if (period === "today") {
        query = `?from=${to}&to=${to}`;
      } else if (period === "7d") {
        const fromDate = new Date(now);
        fromDate.setDate(fromDate.getDate() - 6);
        query = `?from=${fromDate.toISOString().slice(0, 10)}&to=${to}`;
      }

      const [salesRes, prodRes, invRes] = await Promise.allSettled([
        apiFetch<{
          data: {
            transactionCount: number;
            netRevenue: number;
            estimatedGrossProfit: number;
            paymentBreakdown: Array<{ method: string; count: number; totalAmount: number }>;
          };
        }>(`/reports/sales${query}`),
        apiFetch<{
          data: Array<{
            productId: number;
            productName: string;
            sku: string;
            totalQtySold: number;
            totalRevenue: number;
          }>;
        }>(`/reports/products${query}`),
        apiFetch<{
          data: {
            summary: {
              totalInventoryValue: number;
              lowStockCount: number;
            };
          };
        }>("/reports/inventory"),
      ]);

      if (!active) return;
      if (salesRes.status === "fulfilled" && salesRes.value.data) {
        setSalesReport(salesRes.value.data);
      }
      if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value.data)) {
        setProductReports(
          prodRes.value.data.slice(0, 8).map((p) => ({
            name: p.productName,
            sku: p.sku,
            qty: Number(p.totalQtySold ?? 0),
            revenue: Number(p.totalRevenue ?? 0),
          }))
        );
      }
      if (invRes.status === "fulfilled" && invRes.value.data?.summary) {
        setInventoryReport({
          totalInventoryValue: Number(invRes.value.data.summary.totalInventoryValue ?? 0),
          lowStockCount: Number(invRes.value.data.summary.lowStockCount ?? 0),
        });
      }
    }

    void loadReports();
    return () => {
      active = false;
    };
  }, [period]);

  const summary = useMemo(() => {
    const refundedCount = sales.filter((s) => s.status === "refunded").length;
    return {
      omzet: salesReport?.netRevenue ?? 0,
      grossProfit: salesReport?.estimatedGrossProfit ?? 0,
      txCount: salesReport?.transactionCount ?? 0,
      refundedCount,
    };
  }, [salesReport, sales]);

  const paymentBreakdown = useMemo(() => {
    const map: Record<string, { count: number; total: number }> = {
      cash: { count: 0, total: 0 },
      qris: { count: 0, total: 0 },
      debit: { count: 0, total: 0 },
      transfer: { count: 0, total: 0 },
    };
    (salesReport?.paymentBreakdown ?? []).forEach((row) => {
      map[row.method] = {
        count: Number(row.count ?? 0),
        total: Number(row.totalAmount ?? 0),
      };
    });
    return Object.entries(map);
  }, [salesReport]);

  const topProducts = productReports;

  const inventoryValuation =
    inventoryReport?.totalInventoryValue ??
    products.filter((p) => p.isActive).reduce((acc, p) => acc + p.stock * p.costPrice, 0);

  const lowStockCount =
    inventoryReport?.lowStockCount ??
    products.filter((p) => p.isActive && p.stock <= p.minimumStock).length;

  return (
    <AppShell title="Laporan Operasional" navKey="laporan">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Ringkasan penjualan bersih, metode pembayaran, produk terlaris, dan nilai persediaan.
          </p>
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
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  period === opt.id
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard label="Omzet Penjualan Bersih" value={formatRupiah(summary.omzet)} tone="success" />
          <StatCard label="Estimasi Laba Kotor" value={formatRupiah(summary.grossProfit)} tone="success" />
          <StatCard
            label="Nilai Persediaan (Modal)"
            value={formatRupiah(inventoryValuation)}
            subtext={`${lowStockCount} produk stok menipis`}
          />
          <StatCard
            label="Transaksi Selesai / Refund"
            value={`${summary.txCount} / ${summary.refundedCount}`}
            tone={summary.refundedCount > 0 ? "warning" : "neutral"}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="Ringkasan Metode Pembayaran" />
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Metode</th>
                    <th className="px-5 py-3 text-right">Transaksi</th>
                    <th className="px-5 py-3 text-right">Total Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paymentBreakdown.map(([method, data]) => (
                    <tr key={method}>
                      <td className="px-5 py-3 font-medium uppercase text-slate-800 dark:text-slate-200">{method}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400">{data.count}</td>
                      <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupiah(data.total)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paymentBreakdown.map(([method, data]) => (
                <div key={method} className="flex items-center justify-between p-4 text-sm">
                  <div>
                    <p className="font-semibold uppercase text-slate-900 dark:text-slate-100">{method}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{data.count} transaksi</p>
                  </div>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(data.total)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Produk Terlaris" />
            {topProducts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Belum ada penjualan pada periode ini"
                  description="Data produk terlaris akan muncul setelah ada transaksi selesai."
                />
              </div>
            ) : (
              <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Produk</th>
                      <th className="px-5 py-3 text-right">Terjual</th>
                      <th className="px-5 py-3 text-right">Omzet</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {topProducts.map((tp) => (
                      <tr key={tp.sku}>
                        <td className="px-5 py-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">{tp.name}</div>
                          <div className="font-mono text-[11px] text-slate-400">{tp.sku}</div>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Badge variant="info">{tp.qty} pcs</Badge>
                        </td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(tp.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {topProducts.map((tp) => (
                  <div key={tp.sku} className="flex items-center justify-between gap-2 p-4">
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-slate-900 dark:text-slate-100 truncate">{tp.name}</p>
                      <p className="font-mono text-[11px] text-slate-400">{tp.sku} · {tp.qty} pcs</p>
                    </div>
                    <span className="font-bold tabular-nums text-sm text-slate-900 dark:text-slate-100 shrink-0">
                      {formatRupiah(tp.revenue)}
                    </span>
                  </div>
                ))}
              </div>
              </>
            )}
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
