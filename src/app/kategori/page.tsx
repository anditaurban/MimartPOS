"use client";

import React, { useState } from "react";
import { Edit2, Plus, Power } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { Category } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";

export default function KategoriPage() {
  const { categories, products, isLoadingData: loading, saveCategory, toggleCategoryStatus, pushToast } = usePos();
  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePagination(categories, 5);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const openCreate = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setError("");
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description);
    setError("");
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await saveCategory({
      id: editing?.id,
      name,
      description,
      isActive: editing ? editing.isActive : true,
    });
    if (!res.ok) {
      setError(res.error ?? "Gagal menyimpan kategori.");
      return;
    }
    pushToast({
      type: "success",
      title: editing ? "Kategori diperbarui" : "Kategori ditambahkan",
    });
    setModalOpen(false);
  };

  return (
    <AppShell title="Kategori Produk" navKey="kategori">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kelola pengelompokan produk untuk memudahkan pencarian di kasir dan laporan.
          </p>
          <Button onClick={openCreate} className="w-full sm:w-auto shrink-0">
            <Plus className="h-4 w-4" />
            Tambah Kategori
          </Button>
        </div>

        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : (
        <Card>
          {categories.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Belum ada kategori"
                description="Tambahkan kategori pertama untuk mengelompokkan produk."
              />
            </div>
          ) : (
            <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3">Nama Kategori</th>
                    <th className="px-5 py-3">Deskripsi</th>
                    <th className="px-5 py-3 text-right">Jumlah Produk</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {paginatedItems.map((cat) => {
                    const count = products.filter((p) => p.categoryId === cat.id).length;
                    return (
                      <tr key={cat.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">{cat.name}</td>
                        <td className="px-5 py-3 text-slate-600 dark:text-slate-400">{cat.description || "-"}</td>
                        <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-700 dark:text-slate-200">{count}</td>
                        <td className="px-5 py-3">
                          <Badge variant={cat.isActive ? "success" : "neutral"}>
                            {cat.isActive ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEdit(cat)}
                              aria-label={`Edit ${cat.name}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={async () => {
                                const res = await toggleCategoryStatus(cat.id);
                                if (res.ok) {
                                  pushToast({
                                    type: "info",
                                    title: `Status ${cat.name} diperbarui`,
                                  });
                                } else {
                                  pushToast({
                                    type: "error",
                                    title: res.error ?? "Gagal mengubah status",
                                  });
                                }
                              }}
                              aria-label={`Ubah status ${cat.name}`}
                            >
                              <Power className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedItems.map((cat) => {
                const count = products.filter((p) => p.categoryId === cat.id).length;
                return (
                  <div key={cat.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{cat.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{cat.description || "-"}</p>
                      </div>
                      <Badge variant={cat.isActive ? "success" : "neutral"}>
                        {cat.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-medium tabular-nums text-slate-600 dark:text-slate-400">
                        {count} produk
                      </span>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(cat)}>
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            const res = await toggleCategoryStatus(cat.id);
                            if (res.ok) {
                              pushToast({ type: "info", title: `Status ${cat.name} diperbarui` });
                            } else {
                              pushToast({ type: "error", title: res.error ?? "Gagal mengubah status" });
                            }
                          }}
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                      </div>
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

      <Dialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Kategori" : "Tambah Kategori"}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nama Kategori"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Minuman"
            required
          />
          <Input
            label="Deskripsi"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Keterangan singkat kategori"
          />
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">Simpan</Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
