"use client";

import React, { useState } from "react";
import { Edit2, Plus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { Supplier } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination, usePagination } from "@/components/ui/Pagination";
import { TableSkeleton } from "@/components/ui/TableSkeleton";
import { useSimulatedLoading } from "@/hooks/useSimulatedLoading";

const EMPTY_SUP = {
  id: "",
  name: "",
  contactName: "",
  phone: "",
  email: "",
  address: "",
  notes: "",
  isActive: true,
};

export default function SupplierPage() {
  const { suppliers, purchases, saveSupplier, pushToast } = usePos();
  const { loading } = useSimulatedLoading();
  const { page, setPage, pageSize, setPageSize, totalItems, totalPages, paginatedItems } =
    usePagination(suppliers, 5);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_SUP);
  const [error, setError] = useState("");

  const openCreate = () => {
    setForm(EMPTY_SUP);
    setError("");
    setModalOpen(true);
  };

  const openEdit = (s: Supplier) => {
    setForm(s);
    setError("");
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = saveSupplier({
      ...form,
      id: form.id || undefined,
    });
    if (!res.ok) {
      setError(res.error ?? "Gagal menyimpan supplier.");
      return;
    }
    pushToast({
      type: "success",
      title: form.id ? "Supplier diperbarui" : "Supplier ditambahkan",
    });
    setModalOpen(false);
  };

  return (
    <AppShell title="Supplier" navKey="supplier">
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Kelola data pemasok barang dan pantau jumlah riwayat pembeliannya.
          </p>
          <Button onClick={openCreate} className="w-full sm:w-auto shrink-0">
            <Plus className="h-4 w-4" />
            Tambah Supplier
          </Button>
        </div>

        {loading ? (
          <TableSkeleton rows={4} cols={7} />
        ) : (
        <Card>
          {suppliers.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Belum ada supplier"
                description="Tambahkan supplier pertama untuk mulai mencatat pembelian."
              />
            </div>
          ) : (
            <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Nama Supplier</th>
                    <th className="px-4 py-3">Kontak</th>
                    <th className="px-4 py-3">Telepon / Email</th>
                    <th className="px-4 py-3">Alamat</th>
                    <th className="px-4 py-3 text-right">Pembelian</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                  {paginatedItems.map((s) => {
                    const poCount = purchases.filter((p) => p.supplierId === s.id).length;
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                          <div>{s.name}</div>
                          {s.notes && <div className="text-xs text-slate-500 dark:text-slate-400">{s.notes}</div>}
                        </td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{s.contactName || "-"}</td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
                          <div>{s.phone}</div>
                          <div>{s.email}</div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate">
                          {s.address || "-"}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">{poCount} PO</td>
                        <td className="px-4 py-3">
                          <Badge variant={s.isActive ? "success" : "neutral"}>
                            {s.isActive ? "Aktif" : "Nonaktif"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(s)}
                            aria-label={`Edit ${s.name}`}
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {paginatedItems.map((s) => {
                const poCount = purchases.filter((p) => p.supplierId === s.id).length;
                return (
                  <div key={s.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 dark:text-slate-100">{s.name}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{s.contactName || "-"} · {s.phone}</p>
                      </div>
                      <Badge variant={s.isActive ? "success" : "neutral"}>
                        {s.isActive ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.address || "-"}</p>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-300">{poCount} PO</span>
                      <Button variant="outline" size="sm" onClick={() => openEdit(s)}>
                        <Edit2 className="h-3.5 w-3.5" />
                        Edit
                      </Button>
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
        title={form.id ? "Edit Supplier" : "Tambah Supplier"}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Nama Supplier"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Nama Kontak (PIC)"
              value={form.contactName}
              onChange={(e) => setForm({ ...form, contactName: e.target.value })}
            />
            <Input
              label="No. Telepon"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              required
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
          <Input
            label="Alamat"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
          <Input
            label="Catatan"
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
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
            <Button type="submit">Simpan Supplier</Button>
          </div>
        </form>
      </Dialog>
    </AppShell>
  );
}
