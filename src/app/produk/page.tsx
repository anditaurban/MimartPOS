"use client";

import React, { useMemo, useState } from "react";
import { Edit2, Plus, Power, Search } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { PERMISSIONS } from "@/lib/permissions";
import { formatRupiah } from "@/lib/format";
import { Product } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog, Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

const EMPTY_FORM = {
  id: "",
  sku: "",
  barcode: "",
  name: "",
  categoryId: "",
  unitId: "",
  costPrice: "0",
  sellingPrice: "0",
  stock: "0",
  minimumStock: "5",
  isActive: true,
};

export default function ProdukPage() {
  const {
    currentUser,
    products,
    categories,
    units,
    settings,
    isLoadingData: loading,
    saveProduct,
    toggleProductStatus,
    pushToast,
  } = usePos();

  const canManage = currentUser ? PERMISSIONS.canManageProducts(currentUser.role) : false;

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "low">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== "all" && p.categoryId !== catFilter) return false;
      if (statusFilter === "active" && !p.isActive) return false;
      if (statusFilter === "inactive" && p.isActive) return false;
      if (statusFilter === "low" && !(p.isActive && p.stock <= p.minimumStock)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, search, catFilter, statusFilter]);

  const {
    page,
    setPage,
    pageSize,
    setPageSize,
    totalItems,
    totalPages,
    paginatedItems,
  } = usePagination(filtered, 8);

  const openCreate = () => {
    setFormError("");
    setForm({
      ...EMPTY_FORM,
      categoryId: categories[0]?.id ?? "",
      unitId: units[0]?.id ?? "",
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setFormError("");
    setForm({
      id: p.id,
      sku: p.sku,
      barcode: p.barcode,
      name: p.name,
      categoryId: p.categoryId,
      unitId: p.unitId,
      costPrice: String(p.costPrice),
      sellingPrice: String(p.sellingPrice),
      stock: String(p.stock),
      minimumStock: String(p.minimumStock),
      isActive: p.isActive,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const costPrice = Number(form.costPrice);
    const sellingPrice = Number(form.sellingPrice);
    const stock = Number(form.stock);
    const minimumStock = Number(form.minimumStock);

    if (
      Number.isNaN(costPrice) ||
      Number.isNaN(sellingPrice) ||
      Number.isNaN(stock) ||
      Number.isNaN(minimumStock)
    ) {
      setFormError("Harga dan stok harus berupa angka valid.");
      return;
    }

    if (sellingPrice < costPrice && !settings.allowNegativeMarginWithWarning) {
      setFormError("Harga jual tidak boleh lebih rendah dari harga modal.");
      return;
    }

    const res = await saveProduct({
      id: form.id || undefined,
      sku: form.sku,
      barcode: form.barcode,
      name: form.name,
      categoryId: form.categoryId,
      unitId: form.unitId,
      costPrice,
      sellingPrice,
      stock,
      minimumStock,
      isActive: form.isActive,
    });

    if (!res.ok) {
      setFormError(res.error ?? "Gagal menyimpan produk.");
      return;
    }

    if (sellingPrice < costPrice) {
      pushToast({
        type: "warning",
        title: "Produk disimpan dengan margin negatif",
        description: "Harga jual lebih rendah dari harga modal.",
      });
    } else {
      pushToast({
        type: "success",
        title: form.id ? "Produk diperbarui" : "Produk ditambahkan",
        description: `${form.name} berhasil disimpan ke server.`,
      });
    }
    setModalOpen(false);
  };

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "-";
  const getUnitAbbr = (id: string) =>
    units.find((u) => u.id === id)?.abbreviation ?? "pcs";

  return (
    <AppShell title="Produk" navKey="produk">
      <div className="space-y-4">
        {/* Filter & Action Bar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:min-w-[220px] sm:flex-1 sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama, SKU, atau barcode..."
                aria-label="Cari produk"
                className="h-10 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter kategori"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="h-10 w-full sm:w-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-200"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status produk"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "active" | "inactive" | "low")
              }
              className="h-10 w-full sm:w-auto rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-700 dark:text-slate-200"
            >
              <option value="all">Semua Status</option>
              <option value="active">Aktif</option>
              <option value="low">Stok Menipis</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>

          {canManage && (
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Tambah Produk
            </Button>
          )}
        </div>

        {/* Product Table */}
        {loading ? (
          <TableSkeleton rows={6} cols={canManage ? 8 : 7} />
        ) : (
        <Card>
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Tidak ada produk"
                description="Belum ada produk yang sesuai dengan filter Anda."
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">SKU / Barcode</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3 text-right">Harga Modal</th>
                      <th className="px-4 py-3 text-right">Harga Jual</th>
                      <th className="px-4 py-3 text-right">Stok</th>
                      <th className="px-4 py-3">Status</th>
                      {canManage && <th className="px-4 py-3 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {paginatedItems.map((p) => {
                    const isLow = p.isActive && p.stock <= p.minimumStock;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">{p.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">
                          <div>{p.sku}</div>
                          {p.barcode && <div className="text-slate-400 dark:text-slate-500">{p.barcode}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{getCategoryName(p.categoryId)}</td>
                        <td className="px-4 py-3 text-right tabular-nums text-slate-600 dark:text-slate-400">
                          {formatRupiah(p.costPrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                          {formatRupiah(p.sellingPrice)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <span className={isLow ? "font-bold text-amber-700 dark:text-amber-400" : "text-slate-800 dark:text-slate-200"}>
                            {p.stock} {getUnitAbbr(p.unitId)}
                          </span>
                          {isLow && (
                            <div className="text-[11px] text-amber-600 dark:text-amber-400">
                              Min {p.minimumStock}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={p.isActive ? "success" : "neutral"}>
                            {p.isActive ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        {canManage && (
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEdit(p)}
                                aria-label={`Edit ${p.name}`}
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setConfirmTarget(p)}
                                aria-label={p.isActive ? `Nonaktifkan ${p.name}` : `Aktifkan ${p.name}`}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedItems.map((p) => {
                const isLow = p.isActive && p.stock <= p.minimumStock;
                return (
                  <div key={p.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100 truncate">
                          {p.name}
                        </p>
                        <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {p.sku} · {getCategoryName(p.categoryId)}
                        </p>
                      </div>
                      <Badge variant={p.isActive ? "success" : "neutral"}>
                        {p.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-2.5 text-xs">
                      <div>
                        <span className="block text-[10px] uppercase text-slate-500 dark:text-slate-400">Modal</span>
                        <span className="font-medium tabular-nums text-slate-700 dark:text-slate-300">{formatRupiah(p.costPrice)}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-slate-500 dark:text-slate-400">Jual</span>
                        <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">{formatRupiah(p.sellingPrice)}</span>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] uppercase text-slate-500 dark:text-slate-400">Stok</span>
                        <span className={`font-bold tabular-nums ${isLow ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-slate-100"}`}>
                          {p.stock} {getUnitAbbr(p.unitId)}
                        </span>
                      </div>
                    </div>
                    {canManage && (
                      <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(p)}>
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmTarget(p)}>
                          <Power className="h-3.5 w-3.5" />
                          {p.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </Button>
                      </div>
                    )}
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

      {/* Add / Edit Dialog */}
      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={form.id ? "Edit Produk" : "Tambah Produk Baru"}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Informasi Dasar
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input
                  label="Nama Produk"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Beras Pandan Wangi 5kg"
                  required
                />
              </div>
              <Input
                label="SKU"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="Contoh: SMB-005"
                required
              />
              <Input
                label="Barcode (Opsional)"
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                placeholder="Contoh: 8991002100059"
              />
              <Select
                label="Kategori"
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
                required
              />
              <Select
                label="Satuan"
                value={form.unitId}
                onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                options={units.map((u) => ({
                  value: u.id,
                  label: `${u.name} (${u.abbreviation})`,
                }))}
                required
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Harga
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Harga Modal (Rp)"
                type="number"
                min={0}
                value={form.costPrice}
                onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                required
              />
              <Input
                label="Harga Jual (Rp)"
                type="number"
                min={0}
                value={form.sellingPrice}
                onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                required
              />
            </div>
          </div>

          <div>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Persediaan
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Stok Awal / Saat Ini"
                type="number"
                min={0}
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                disabled={Boolean(form.id)}
                helperText={form.id ? "Ubah stok melalui menu Stok / Pembelian." : undefined}
                required
              />
              <Input
                label="Stok Minimum"
                type="number"
                min={0}
                value={form.minimumStock}
                onChange={(e) => setForm({ ...form, minimumStock: e.target.value })}
                required
              />
            </div>
          </div>

          {formError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
              {formError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan Produk</Button>
          </div>
        </form>
      </Dialog>

      {/* Confirm Toggle Status */}
      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={async () => {
          if (!confirmTarget) return;
          const res = await toggleProductStatus(confirmTarget.id);
          if (res.ok) {
            pushToast({
              type: "info",
              title: confirmTarget.isActive ? "Produk dinonaktifkan" : "Produk diaktifkan",
              description: `${confirmTarget.name} diperbarui. Histori transaksi tetap terjaga.`,
            });
          } else {
            pushToast({
              type: "error",
              title: "Gagal mengubah status produk",
              description: res.error,
            });
          }
          setConfirmTarget(null);
        }}
        title={confirmTarget?.isActive ? "Nonaktifkan Produk?" : "Aktifkan Produk?"}
        description={
          confirmTarget?.isActive
            ? `Produk "${confirmTarget.name}" tidak akan muncul di POS, namun histori transaksinya tetap tersimpan.`
            : `Produk "${confirmTarget?.name}" akan kembali tersedia di POS.`
        }
        confirmLabel={confirmTarget?.isActive ? "Ya, Nonaktifkan" : "Ya, Aktifkan"}
        variant={confirmTarget?.isActive ? "danger" : "primary"}
      />
    </AppShell>
  );
}
