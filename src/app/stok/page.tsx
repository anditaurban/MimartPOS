"use client";

import React, { useMemo, useState } from "react";
import { ArrowDownUp, Search, SlidersHorizontal } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { formatDateTime } from "@/lib/format";
import { StockAdjustmentReason, StockMovementType } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";

const MOVEMENT_LABELS: Record<StockMovementType, { label: string; variant: "success" | "danger" | "warning" | "info" | "neutral" }> = {
  sale: { label: "Penjualan", variant: "neutral" },
  purchase_receive: { label: "Penerimaan PO", variant: "success" },
  adjustment_in: { label: "Penyesuaian (+)", variant: "info" },
  adjustment_out: { label: "Penyesuaian (-)", variant: "warning" },
  refund_in: { label: "Retur / Refund", variant: "info" },
};

export default function StokPage() {
  const { products, stockMovements, adjustStock, pushToast } = usePos();
  const { loading } = useSimulatedLoading();
  const [tab, setTab] = useState<"stock" | "movements">("stock");
  const [search, setSearch] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);

  const [adjOpen, setAdjOpen] = useState(false);
  const [adjProductId, setAdjProductId] = useState("");
  const [adjType, setAdjType] = useState<"in" | "out">("out");
  const [adjQty, setAdjQty] = useState("1");
  const [adjReason, setAdjReason] = useState<StockAdjustmentReason>("rusak");
  const [adjNotes, setAdjNotes] = useState("");
  const [adjError, setAdjError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (onlyLow && !(p.isActive && p.stock <= p.minimumStock)) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });
  }, [products, search, onlyLow]);

  const filteredMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockMovements.filter((m) => {
      if (!q) return true;
      return (
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.referenceNumber.toLowerCase().includes(q)
      );
    });
  }, [stockMovements, search]);

  const stockPag = usePagination(filteredProducts, 8);
  const movPag = usePagination(filteredMovements, 8);

  const selectedProduct = products.find((p) => p.id === adjProductId);
  const numericQty = Math.abs(Number(adjQty) || 0);
  const signedDelta = adjType === "in" ? numericQty : -numericQty;
  const projectedStock = selectedProduct ? selectedProduct.stock + signedDelta : 0;

  const openAdjust = (productId?: string) => {
    setAdjProductId(productId ?? products[0]?.id ?? "");
    setAdjType("out");
    setAdjQty("1");
    setAdjReason("rusak");
    setAdjNotes("");
    setAdjError("");
    setAdjOpen(true);
  };

  const handleValidateAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    setAdjError("");
    if (!selectedProduct) {
      setAdjError("Pilih produk terlebih dahulu.");
      return;
    }
    if (numericQty <= 0) {
      setAdjError("Jumlah perubahan harus lebih dari 0.");
      return;
    }
    if (projectedStock < 0) {
      setAdjError(`Stok akhir tidak boleh negatif (stok saat ini ${selectedProduct.stock}).`);
      return;
    }
    setConfirmOpen(true);
  };

  const handleConfirmAdjust = () => {
    if (!selectedProduct) return;
    const res = adjustStock(selectedProduct.id, signedDelta, adjReason, adjNotes);
    setConfirmOpen(false);
    if (!res.ok) {
      setAdjError(res.error ?? "Gagal menyesuaikan stok.");
      return;
    }
    pushToast({
      type: "success",
      title: "Stok berhasil disesuaikan",
      description: `${selectedProduct.name}: ${selectedProduct.stock} → ${projectedStock} (Simulasi).`,
    });
    setAdjOpen(false);
  };

  return (
    <AppShell title="Persediaan & Kartu Stok" navKey="stok">
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setTab("stock")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "stock"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Stok Produk
              </button>
              <button
                type="button"
                onClick={() => setTab("movements")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === "movements"
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs"
                    : "text-slate-600 dark:text-slate-400"
                }`}
              >
                Kartu Stok ({stockMovements.length})
              </button>
            </div>

            <div className="relative w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari produk / SKU / referensi..."
                aria-label="Cari stok"
                className="h-9 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>

            {tab === "stock" && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyLow}
                  onChange={(e) => setOnlyLow(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
                />
                Hanya stok menipis
              </label>
            )}
          </div>

          <Button onClick={() => openAdjust()}>
            <SlidersHorizontal className="h-4 w-4" />
            Penyesuaian Stok
          </Button>
        </div>

        {/* Tab 1: Current Stock */}
        {loading ? (
          <TableSkeleton rows={6} cols={6} />
        ) : tab === "stock" ? (
          <Card>
            {filteredProducts.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Tidak ada data stok"
                  description="Tidak ada produk yang cocok dengan filter."
                />
              </div>
            ) : (
              <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-5 py-3">Produk</th>
                      <th className="px-5 py-3">SKU</th>
                      <th className="px-5 py-3 text-right">Stok Sistem</th>
                      <th className="px-5 py-3 text-right">Stok Min.</th>
                      <th className="px-5 py-3">Kondisi</th>
                      <th className="px-5 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {stockPag.paginatedItems.map((p) => {
                      const isLow = p.isActive && p.stock <= p.minimumStock;
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{p.name}</td>
                          <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{p.sku}</td>
                          <td className="px-5 py-3 text-right font-bold tabular-nums text-slate-900 dark:text-slate-100">{p.stock}</td>
                          <td className="px-5 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400">{p.minimumStock}</td>
                          <td className="px-5 py-3">
                            {!p.isActive ? (
                              <Badge variant="neutral">Nonaktif</Badge>
                            ) : p.stock === 0 ? (
                              <Badge variant="danger">Habis</Badge>
                            ) : isLow ? (
                              <Badge variant="warning">Menipis</Badge>
                            ) : (
                              <Badge variant="success">Aman</Badge>
                            )}
                          </td>
                          <td className="px-5 py-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openAdjust(p.id)}
                            >
                              <ArrowDownUp className="h-3.5 w-3.5" />
                              Sesuaikan
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {stockPag.paginatedItems.map((p) => {
                  const isLow = p.isActive && p.stock <= p.minimumStock;
                  return (
                    <div key={p.id} className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{p.name}</p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{p.sku}</p>
                        </div>
                        {!p.isActive ? (
                          <Badge variant="neutral">Nonaktif</Badge>
                        ) : p.stock === 0 ? (
                          <Badge variant="danger">Habis</Badge>
                        ) : isLow ? (
                          <Badge variant="warning">Menipis</Badge>
                        ) : (
                          <Badge variant="success">Aman</Badge>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Stok: <strong className="text-slate-900 dark:text-slate-100 tabular-nums">{p.stock}</strong> (Min {p.minimumStock})
                        </span>
                        <Button variant="outline" size="sm" onClick={() => openAdjust(p.id)}>
                          <ArrowDownUp className="h-3.5 w-3.5" />
                          Sesuaikan
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={stockPag.page}
                totalPages={stockPag.totalPages}
                totalItems={stockPag.totalItems}
                pageSize={stockPag.pageSize}
                onPageChange={stockPag.setPage}
                onPageSizeChange={stockPag.setPageSize}
              />
              </>
            )}
          </Card>
        ) : (
          /* Tab 2: Stock Movements */
          <Card>
            {filteredMovements.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Belum ada riwayat pergerakan"
                  description="Setiap penjualan, penerimaan pembelian, dan penyesuaian stok akan tercatat di sini."
                />
              </div>
            ) : (
              <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Waktu</th>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Tipe</th>
                      <th className="px-4 py-3 text-right">Perubahan</th>
                      <th className="px-4 py-3 text-right">Sebelum → Sesudah</th>
                      <th className="px-4 py-3">Referensi / Alasan</th>
                      <th className="px-4 py-3">Petugas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {movPag.paginatedItems.map((m) => {
                      const meta = MOVEMENT_LABELS[m.movementType];
                      return (
                        <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                            {formatDateTime(m.createdAt)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{m.productName}</div>
                            <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{m.sku}</div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={meta.variant}>{meta.label}</Badge>
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-bold tabular-nums ${
                              m.qtyChange > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                            }`}
                          >
                            {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange}
                          </td>
                          <td className="px-4 py-3 text-right text-xs tabular-nums text-slate-600 dark:text-slate-400">
                            {m.stockBefore} → <span className="font-semibold text-slate-900 dark:text-slate-100">{m.stockAfter}</span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                            <div className="font-mono">{m.referenceNumber}</div>
                            <div className="text-slate-500 dark:text-slate-400">{m.reason}</div>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-300">{m.createdBy}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {movPag.paginatedItems.map((m) => {
                  const meta = MOVEMENT_LABELS[m.movementType];
                  return (
                    <div key={m.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">{m.productName}</p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">{m.referenceNumber}</p>
                        </div>
                        <Badge variant={meta.variant}>{meta.label}</Badge>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-bold tabular-nums ${m.qtyChange > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}`}>
                          {m.qtyChange > 0 ? `+${m.qtyChange}` : m.qtyChange} ({m.stockBefore} → {m.stockAfter})
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">{m.createdBy}</span>
                      </div>
                      <p className="text-[11px] text-slate-400">{m.reason} · {formatDateTime(m.createdAt)}</p>
                    </div>
                  );
                })}
              </div>
              <Pagination
                page={movPag.page}
                totalPages={movPag.totalPages}
                totalItems={movPag.totalItems}
                pageSize={movPag.pageSize}
                onPageChange={movPag.setPage}
                onPageSizeChange={movPag.setPageSize}
              />
              </>
            )}
          </Card>
        )}
      </div>

      {/* Adjustment Modal */}
      <Dialog
        open={adjOpen}
        onClose={() => setAdjOpen(false)}
        title="Penyesuaian Stok"
        description="Perubahan stok wajib menyertakan alasan dan dicatat di kartu stok."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleValidateAdjust} className="space-y-4">
          <Select
            label="Produk"
            value={adjProductId}
            onChange={(e) => setAdjProductId(e.target.value)}
            options={products.map((p) => ({
              value: p.id,
              label: `${p.name} (Stok: ${p.stock})`,
            }))}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Jenis Perubahan"
              value={adjType}
              onChange={(e) => setAdjType(e.target.value as "in" | "out")}
              options={[
                { value: "out", label: "Pengurangan (-)" },
                { value: "in", label: "Penambahan (+)" },
              ]}
            />
            <Input
              label="Jumlah"
              type="number"
              min={1}
              value={adjQty}
              onChange={(e) => setAdjQty(e.target.value)}
              required
            />
          </div>

          <Select
            label="Alasan Penyesuaian"
            value={adjReason}
            onChange={(e) => setAdjReason(e.target.value as StockAdjustmentReason)}
            options={[
              { value: "rusak", label: "Barang Rusak" },
              { value: "hilang", label: "Barang Hilang / Selisih Opname" },
              { value: "kedaluwarsa", label: "Kedaluwarsa" },
              { value: "koreksi", label: "Koreksi Input" },
              { value: "lainnya", label: "Lainnya" },
            ]}
            required
          />

          <Input
            label="Catatan Tambahan (Opsional)"
            value={adjNotes}
            onChange={(e) => setAdjNotes(e.target.value)}
            placeholder="Contoh: Kemasan sobek saat display"
          />

          {selectedProduct && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Stok Saat Ini:</span>
                <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{selectedProduct.stock}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-400">Dampak Perubahan:</span>
                <span className={signedDelta >= 0 ? "font-semibold tabular-nums text-emerald-700 dark:text-emerald-400" : "font-semibold tabular-nums text-red-600 dark:text-red-400"}>
                  {signedDelta >= 0 ? `+${signedDelta}` : signedDelta}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-700 pt-1">
                <span className="font-medium text-slate-700 dark:text-slate-200">Stok Setelah Penyesuaian:</span>
                <span className={`font-bold tabular-nums ${projectedStock < 0 ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-100"}`}>
                  {projectedStock}
                </span>
              </div>
            </div>
          )}

          {adjError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {adjError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setAdjOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Tinjau & Konfirmasi</Button>
          </div>
        </form>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmAdjust}
        title="Konfirmasi Penyesuaian Stok"
        description={`Stok "${selectedProduct?.name}" akan diubah dari ${selectedProduct?.stock} menjadi ${projectedStock} dengan alasan "${adjReason}".`}
        confirmLabel="Ya, Simpan Penyesuaian"
        variant="primary"
      />
    </AppShell>
  );
}
