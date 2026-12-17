"use client";

import React, { useMemo, useState } from "react";
import { Eye, Printer, RotateCcw, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { PaymentMethod, Sale, SaleStatus } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

export default function TransaksiPage() {
  const {
    currentUser,
    sales,
    settings,
    isLoadingData: loading,
    refundSale,
    fetchSaleDetail,
    reprintReceipt,
    pushToast,
  } = usePos();
  const canViewAll = currentUser ? PERMISSIONS.canViewAllSales(currentUser.role) : false;
  const canRefund = currentUser ? PERMISSIONS.canRefundSale(currentUser.role) : false;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SaleStatus>("all");
  const [methodFilter, setMethodFilter] = useState<"all" | PaymentMethod>("all");
  const [detailSale, setDetailSale] = useState<Sale | null>(null);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [restockItems, setRestockItems] = useState(true);
  const [refundError, setRefundError] = useState("");
  const [confirmRefundOpen, setConfirmRefundOpen] = useState(false);

  const visibleSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (!canViewAll && currentUser && s.cashierId !== currentUser.id) return false;
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (methodFilter !== "all" && s.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        s.invoiceNumber.toLowerCase().includes(q) ||
        s.cashierName.toLowerCase().includes(q)
      );
    });
  }, [sales, canViewAll, currentUser, statusFilter, methodFilter, search]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePagination(visibleSales, 8);

  const openRefundModal = () => {
    setRefundReason("");
    setRestockItems(true);
    setRefundError("");
    setRefundOpen(true);
  };

  const handleValidateRefund = (e: React.FormEvent) => {
    e.preventDefault();
    setRefundError("");
    if (!refundReason.trim()) {
      setRefundError("Alasan refund wajib diisi.");
      return;
    }
    setConfirmRefundOpen(true);
  };

  const openDetail = async (sale: Sale) => {
    setDetailSale(sale);
    const full = await fetchSaleDetail(sale.id);
    if (full) setDetailSale(full);
  };

  const handleConfirmRefund = async () => {
    if (!detailSale) return;
    const res = await refundSale(detailSale.id, refundReason, restockItems);
    setConfirmRefundOpen(false);
    if (!res.ok || !res.data) {
      setRefundError(res.error ?? "Gagal memproses refund.");
      return;
    }
    pushToast({
      type: "success",
      title: "Refund dicatat",
      description: `${res.data.invoiceNumber} berstatus Refund. Transaksi asli tetap tersimpan.`,
    });
    setDetailSale(res.data);
    setRefundOpen(false);
  };

  return (
    <AppShell title="Riwayat Transaksi" navKey="transaksi">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="relative w-full sm:min-w-[220px] sm:flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. invoice atau nama kasir..."
              aria-label="Cari transaksi"
              className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <select
            aria-label="Filter metode pembayaran"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as "all" | PaymentMethod)}
            className="h-10 w-full sm:w-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Metode</option>
            <option value="cash">Tunai</option>
            <option value="qris">QRIS</option>
            <option value="debit">Debit</option>
            <option value="transfer">Transfer</option>
          </select>
          <select
            aria-label="Filter status transaksi"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "all" | SaleStatus)}
            className="h-10 w-full sm:w-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="all">Semua Status</option>
            <option value="completed">Selesai</option>
            <option value="refunded">Refund</option>
          </select>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : (
        <Card>
          {visibleSales.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Tidak ada transaksi"
                description="Belum ada transaksi yang sesuai dengan filter."
              />
            </div>
          ) : (
            <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">No. Invoice</th>
                    <th className="px-4 py-3">Waktu</th>
                    <th className="px-4 py-3">Kasir</th>
                    <th className="px-4 py-3">Metode</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {paginatedItems.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {s.invoiceNumber}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{formatDateTime(s.soldAt)}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{s.cashierName}</td>
                      <td className="px-4 py-3 uppercase text-xs font-semibold text-slate-600 dark:text-slate-400">
                        {s.paymentMethod}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupiah(s.total)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={s.status === "completed" ? "success" : "danger"}>
                          {s.status === "completed" ? "Selesai" : "Refund"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void openDetail(s)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedItems.map((s) => (
                <div key={s.id} className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{s.invoiceNumber}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{s.cashierName} · {s.paymentMethod.toUpperCase()}</p>
                    </div>
                    <Badge variant={s.status === "completed" ? "success" : "danger"}>
                      {s.status === "completed" ? "Selesai" : "Refund"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(s.total)}</p>
                      <p className="text-[11px] text-slate-400">{formatDateTime(s.soldAt)}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => void openDetail(s)}>
                      <Eye className="h-3.5 w-3.5" />
                      Detail
                    </Button>
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              page={page}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
            </>
          )}
        </Card>
        )}
      </div>

      {/* Sale Detail Dialog */}
      <Dialog
        open={Boolean(detailSale)}
        onClose={() => setDetailSale(null)}
        title={detailSale ? `Detail ${detailSale.invoiceNumber}` : "Detail Transaksi"}
        maxWidth="max-w-lg"
      >
        {detailSale && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Waktu:</span>{" "}
                <span className="font-medium text-slate-900 dark:text-slate-100">{formatDateTime(detailSale.soldAt)}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Kasir:</span>{" "}
                <span className="font-medium text-slate-900 dark:text-slate-100">{detailSale.cashierName}</span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Metode:</span>{" "}
                <span className="font-medium uppercase text-slate-900 dark:text-slate-100">
                  {detailSale.paymentMethod}
                </span>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Status:</span>{" "}
                <Badge variant={detailSale.status === "completed" ? "success" : "danger"}>
                  {detailSale.status === "completed" ? "Selesai" : "Refund"}
                </Badge>
              </div>
            </div>

            {detailSale.status === "refunded" && (
              <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 p-3 text-xs text-red-800 dark:text-red-300">
                <p className="font-semibold">Transaksi telah di-refund</p>
                <p>Alasan: {detailSale.refundReason}</p>
                <p>Oleh: {detailSale.refundedBy}</p>
              </div>
            )}

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 font-semibold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Produk</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Harga</th>
                      <th className="px-3 py-2 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {detailSale.items.map((i) => (
                      <tr key={i.id}>
                        <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">{i.productName}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">{i.qty}</td>
                        <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatRupiah(i.unitPrice)}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(i.lineTotal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-700">
                {detailSale.items.map((i) => (
                  <div key={i.id} className="flex items-center justify-between gap-2 p-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{i.productName}</p>
                      <p className="tabular-nums text-slate-500 dark:text-slate-400">{i.qty} × {formatRupiah(i.unitPrice)}</p>
                    </div>
                    <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">{formatRupiah(i.lineTotal)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1 text-sm border-t border-slate-200 dark:border-slate-700 pt-3">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupiah(detailSale.subtotal)}</span>
              </div>
              {detailSale.transactionDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Diskon</span>
                  <span className="tabular-nums">-{formatRupiah(detailSale.transactionDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-slate-900 dark:text-slate-100 text-base">
                <span>Total</span>
                <span className="tabular-nums">{formatRupiah(detailSale.total)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Dibayar / Kembalian</span>
                <span className="tabular-nums">
                  {formatRupiah(detailSale.paidAmount)} / {formatRupiah(detailSale.changeAmount)}
                </span>
              </div>
              <p className="pt-1 text-[11px] text-slate-400">{settings.storeName}</p>
            </div>

            <div className="no-print flex flex-wrap justify-end gap-2 pt-2">
              {canRefund && detailSale.status === "completed" && (
                <Button variant="danger" onClick={openRefundModal}>
                  <RotateCcw className="h-4 w-4" />
                  Refund Transaksi
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => {
                  if (detailSale) void reprintReceipt(detailSale.id);
                  window.print();
                }}
              >
                <Printer className="h-4 w-4" />
                Cetak Ulang Struk
              </Button>
              <Button onClick={() => setDetailSale(null)}>Tutup</Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Refund Reason Dialog */}
      <Dialog
        open={refundOpen}
        onClose={() => setRefundOpen(false)}
        title="Refund / Pembatalan Transaksi"
        description="Transaksi asli tetap tersimpan untuk audit."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleValidateRefund} className="space-y-4">
          <Input
            label="Alasan Refund"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            placeholder="Contoh: Pelanggan batal / barang cacat"
            required
          />
          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={restockItems}
              onChange={(e) => setRestockItems(e.target.checked)}
              className="mt-0.5 rounded border-slate-300 text-emerald-600"
            />
            <span>
              <strong>Kembalikan barang ke stok</strong> (centang jika barang secara fisik layak dijual kembali).
            </span>
          </label>
          {refundError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {refundError}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRefundOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="danger">
              Lanjutkan Refund
            </Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmRefundOpen}
        onClose={() => setConfirmRefundOpen(false)}
        onConfirm={handleConfirmRefund}
        title="Konfirmasi Refund"
        description={`Yakin ingin me-refund transaksi ${detailSale?.invoiceNumber} senilai ${formatRupiah(detailSale?.total ?? 0)}?`}
        confirmLabel="Ya, Proses Refund"
      />
    </AppShell>
  );
}
