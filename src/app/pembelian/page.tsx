"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, Eye, PackageCheck, Plus, Trash2, XCircle } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { PERMISSIONS } from "@/lib/permissions";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { Purchase, PurchaseStatus } from "@/types/pos";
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

const STATUS_BADGE: Record<PurchaseStatus, { label: string; variant: "neutral" | "warning" | "success" | "danger" }> = {
  draft: { label: "Draft", variant: "neutral" },
  partial: { label: "Diterima Sebagian", variant: "warning" },
  completed: { label: "Selesai", variant: "success" },
  cancelled: { label: "Dibatalkan", variant: "danger" },
};

export default function PembelianPage() {
  const {
    currentUser,
    purchases,
    suppliers,
    products,
    createPurchase,
    receivePurchase,
    cancelPurchase,
    pushToast,
  } = usePos();

  const canCreate = currentUser ? PERMISSIONS.canCreatePurchase(currentUser.role) : false;
  const canReceive = currentUser ? PERMISSIONS.canReceivePurchase(currentUser.role) : false;
  const { loading } = useSimulatedLoading();

  const [statusFilter, setStatusFilter] = useState<"all" | PurchaseStatus>("all");
  const [createOpen, setCreateOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [notes, setNotes] = useState("");
  const [discount, setDiscount] = useState("0");
  const [poItems, setPoItems] = useState<Array<{ productId: string; qtyOrdered: number; unitCost: number }>>([]);
  const [createError, setCreateError] = useState("");

  const [detailPo, setDetailPo] = useState<Purchase | null>(null);
  const [receiveMode, setReceiveMode] = useState(false);
  const [receiveMap, setReceiveMap] = useState<Record<string, number>>({});
  const [cancelTarget, setCancelTarget] = useState<Purchase | null>(null);

  const filtered = useMemo(() => {
    return purchases.filter((p) => (statusFilter === "all" ? true : p.status === statusFilter));
  }, [purchases, statusFilter]);

  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePagination(filtered, 5);

  const openCreate = () => {
    setSupplierId(suppliers[0]?.id ?? "");
    setNotes("");
    setDiscount("0");
    const firstProd = products[0];
    setPoItems(
      firstProd
        ? [{ productId: firstProd.id, qtyOrdered: 10, unitCost: firstProd.costPrice }]
        : []
    );
    setCreateError("");
    setCreateOpen(true);
  };

  const addPoRow = () => {
    const firstProd = products[0];
    if (!firstProd) return;
    setPoItems((prev) => [
      ...prev,
      { productId: firstProd.id, qtyOrdered: 5, unitCost: firstProd.costPrice },
    ]);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError("");
    if (poItems.length === 0) {
      setCreateError("Minimal tambahkan 1 item produk.");
      return;
    }
    const invalid = poItems.some((i) => i.qtyOrdered <= 0 || i.unitCost < 0);
    if (invalid) {
      setCreateError("Kuantitas harus > 0 dan harga beli tidak boleh negatif.");
      return;
    }

    const res = createPurchase({
      supplierId,
      notes,
      discount: Number(discount) || 0,
      items: poItems,
    });

    if (!res.ok || !res.data) {
      setCreateError(res.error ?? "Gagal membuat pembelian.");
      return;
    }

    pushToast({
      type: "success",
      title: "Pembelian dibuat (Draft)",
      description: `${res.data.purchaseNumber} siap untuk penerimaan barang.`,
    });
    setCreateOpen(false);
  };

  const openDetail = (po: Purchase, startReceive = false) => {
    setDetailPo(po);
    setReceiveMode(startReceive);
    const initMap: Record<string, number> = {};
    po.items.forEach((item) => {
      initMap[item.id] = Math.max(0, item.qtyOrdered - item.qtyReceived);
    });
    setReceiveMap(initMap);
  };

  const handleConfirmReceive = () => {
    if (!detailPo) return;
    const res = receivePurchase(detailPo.id, receiveMap);
    if (!res.ok || !res.data) {
      pushToast({ type: "error", title: "Gagal menerima barang", description: res.error });
      return;
    }
    pushToast({
      type: "success",
      title: "Penerimaan barang dicatat",
      description: `Stok bertambah dan ${res.data.purchaseNumber} berstatus ${STATUS_BADGE[res.data.status].label}.`,
    });
    setDetailPo(res.data);
    setReceiveMode(false);
  };

  const createSubtotal = poItems.reduce((acc, i) => acc + i.qtyOrdered * i.unitCost, 0);

  return (
    <AppShell title="Pembelian & Penerimaan" navKey="pembelian">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "Semua" },
                { id: "draft", label: "Draft" },
                { id: "partial", label: "Diterima Sebagian" },
                { id: "completed", label: "Selesai" },
                { id: "cancelled", label: "Dibatalkan" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  statusFilter === opt.id
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {canCreate && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Buat Pembelian
            </Button>
          )}
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={7} />
        ) : (
        <Card>
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Belum ada pembelian"
                description="Buat catatan pembelian ke supplier untuk menambah stok barang."
              />
            </div>
          ) : (
            <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">No. Pembelian</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3 text-right">Item</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {paginatedItems.map((po) => {
                    const st = STATUS_BADGE[po.status];
                    const canReceiveThis =
                      canReceive && (po.status === "draft" || po.status === "partial");
                    return (
                      <tr key={po.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {po.purchaseNumber}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">{po.supplierName}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                          {formatDateTime(po.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-slate-300">{po.items.length}</td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(po.total)}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={st.variant}>{st.label}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openDetail(po, false)}
                              aria-label={`Detail ${po.purchaseNumber}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Detail
                            </Button>
                            {canReceiveThis && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openDetail(po, true)}
                              >
                                <PackageCheck className="h-3.5 w-3.5" />
                                Terima
                              </Button>
                            )}
                            {canCreate && po.status === "draft" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setCancelTarget(po)}
                                aria-label={`Batalkan ${po.purchaseNumber}`}
                              >
                                <XCircle className="h-3.5 w-3.5 text-red-600" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedItems.map((po) => {
                const st = STATUS_BADGE[po.status];
                const canReceiveThis =
                  canReceive && (po.status === "draft" || po.status === "partial");
                return (
                  <div key={po.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">{po.purchaseNumber}</p>
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{po.supplierName}</p>
                      </div>
                      <Badge variant={st.variant}>{st.label}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{po.items.length} item · {formatDateTime(po.createdAt)}</span>
                      <span className="text-sm font-bold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(po.total)}</span>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <Button variant="outline" size="sm" onClick={() => openDetail(po, false)}>
                        <Eye className="h-3.5 w-3.5" />
                        Detail
                      </Button>
                      {canReceiveThis && (
                        <Button size="sm" onClick={() => openDetail(po, true)}>
                          <PackageCheck className="h-3.5 w-3.5" />
                          Terima
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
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

      {/* Create Purchase Dialog */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Buat Pembelian Baru (Draft)"
        description="Draft belum menambah stok sampai barang diterima."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Supplier"
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
              required
            />
            <Input
              label="Catatan (Opsional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Restock mingguan"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase text-slate-500">Daftar Produk</span>
              <Button type="button" variant="outline" size="sm" onClick={addPoRow}>
                <Plus className="h-3.5 w-3.5" />
                Tambah Baris
              </Button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {poItems.map((row, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 p-2.5">
                  <div className="col-span-12 sm:col-span-5">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Produk</label>
                    <select
                      value={row.productId}
                      onChange={(e) => {
                        const prod = products.find((p) => p.id === e.target.value);
                        setPoItems((prev) =>
                          prev.map((r, i) =>
                            i === idx
                              ? { ...r, productId: e.target.value, unitCost: prod?.costPrice ?? r.unitCost }
                              : r
                          )
                        );
                      }}
                      className="h-9 w-full rounded-md border border-slate-300 bg-white px-2 text-xs"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Qty</label>
                    <input
                      type="number"
                      min={1}
                      value={row.qtyOrdered}
                      onChange={(e) =>
                        setPoItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, qtyOrdered: Number(e.target.value) || 0 } : r
                          )
                        )
                      }
                      className="h-9 w-full rounded-md border border-slate-300 px-2 text-xs"
                    />
                  </div>
                  <div className="col-span-5 sm:col-span-3">
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">Harga Beli</label>
                    <input
                      type="number"
                      min={0}
                      value={row.unitCost}
                      onChange={(e) =>
                        setPoItems((prev) =>
                          prev.map((r, i) =>
                            i === idx ? { ...r, unitCost: Number(e.target.value) || 0 } : r
                          )
                        )
                      }
                      className="h-9 w-full rounded-md border border-slate-300 px-2 text-xs"
                    />
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-right">
                    <button
                      type="button"
                      onClick={() => setPoItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Hapus baris"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 text-sm">
            <span className="text-slate-600">Estimasi Total Pembelian</span>
            <span className="text-base font-bold text-slate-900">
              {formatRupiah(Math.max(0, createSubtotal - (Number(discount) || 0)))}
            </span>
          </div>

          {createError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {createError}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Draft Pembelian</Button>
          </div>
        </form>
      </Dialog>

      {/* Detail & Receive Dialog */}
      <Dialog
        open={Boolean(detailPo)}
        onClose={() => setDetailPo(null)}
        title={detailPo ? `Pembelian ${detailPo.purchaseNumber}` : "Detail Pembelian"}
        description={detailPo ? `Supplier: ${detailPo.supplierName}` : undefined}
        maxWidth="max-w-2xl"
      >
        {detailPo && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 p-3 text-xs">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Status: </span>
                <Badge variant={STATUS_BADGE[detailPo.status].variant}>
                  {STATUS_BADGE[detailPo.status].label}
                </Badge>
              </div>
              <div className="text-slate-600 dark:text-slate-300">Dibuat oleh: {detailPo.createdBy}</div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700">
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 font-semibold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2">Produk</th>
                      <th className="px-3 py-2 text-right">Dipesan</th>
                      <th className="px-3 py-2 text-right">Diterima</th>
                      <th className="px-3 py-2 text-right">Harga Beli</th>
                      {receiveMode && <th className="px-3 py-2 text-right">Terima Sekarang</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {detailPo.items.map((item) => {
                      const remaining = item.qtyOrdered - item.qtyReceived;
                      return (
                        <tr key={item.id}>
                          <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                            {item.productName}
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">{item.qtyOrdered}</td>
                          <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">{item.qtyReceived}</td>
                          <td className="px-3 py-2 text-right tabular-nums text-slate-700 dark:text-slate-300">{formatRupiah(item.unitCost)}</td>
                          {receiveMode && (
                            <td className="px-3 py-2 text-right">
                              {remaining > 0 ? (
                                <input
                                  type="number"
                                  min={0}
                                  max={remaining}
                                  value={receiveMap[item.id] ?? 0}
                                  onChange={(e) =>
                                    setReceiveMap((prev) => ({
                                      ...prev,
                                      [item.id]: Math.max(0, Math.min(remaining, Number(e.target.value) || 0)),
                                    }))
                                  }
                                  className="h-8 w-20 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 text-right tabular-nums text-slate-900 dark:text-slate-100"
                                />
                              ) : (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium">Lengkap</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="sm:hidden divide-y divide-slate-100 dark:divide-slate-700">
                {detailPo.items.map((item) => {
                  const remaining = item.qtyOrdered - item.qtyReceived;
                  return (
                    <div key={item.id} className="p-3 space-y-2 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{item.productName}</p>
                      <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
                        <span className="tabular-nums">Pesan: {item.qtyOrdered} · Terima: {item.qtyReceived}</span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(item.unitCost)}</span>
                      </div>
                      {receiveMode && (
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-slate-500 dark:text-slate-400">Terima sekarang:</span>
                          {remaining > 0 ? (
                            <input
                              type="number"
                              min={0}
                              max={remaining}
                              value={receiveMap[item.id] ?? 0}
                              onChange={(e) =>
                                setReceiveMap((prev) => ({
                                  ...prev,
                                  [item.id]: Math.max(0, Math.min(remaining, Number(e.target.value) || 0)),
                                }))
                              }
                              className="h-9 w-24 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 text-right tabular-nums text-slate-900 dark:text-slate-100"
                            />
                          ) : (
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Lengkap</span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
              <span className="text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                Total: {formatRupiah(detailPo.total)}
              </span>
              <div className="flex gap-2">
                {receiveMode ? (
                  <>
                    <Button variant="outline" onClick={() => setReceiveMode(false)}>
                      Batal
                    </Button>
                    <Button onClick={handleConfirmReceive}>
                      <CheckCircle2 className="h-4 w-4" />
                      Konfirmasi Penerimaan
                    </Button>
                  </>
                ) : (
                  <>
                    {canReceive && (detailPo.status === "draft" || detailPo.status === "partial") && (
                      <Button onClick={() => setReceiveMode(true)}>
                        <PackageCheck className="h-4 w-4" />
                        Terima Barang
                      </Button>
                    )}
                    <Button variant="outline" onClick={() => setDetailPo(null)}>
                      Tutup
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </Dialog>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() => {
          if (!cancelTarget) return;
          cancelPurchase(cancelTarget.id);
          pushToast({
            type: "info",
            title: "Pembelian dibatalkan",
            description: `${cancelTarget.purchaseNumber} diubah menjadi Dibatalkan.`,
          });
          setCancelTarget(null);
        }}
        title="Batalkan Draft Pembelian?"
        description={`Pembelian "${cancelTarget?.purchaseNumber}" akan ditandai sebagai Dibatalkan.`}
        confirmLabel="Ya, Batalkan"
      />
    </AppShell>
  );
}
