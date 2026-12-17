"use client";

import React, { useState } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { PaymentMethod, StoreSettings } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader } from "@/components/ui/Card";

const ALL_METHODS: Array<{ id: PaymentMethod; label: string }> = [
  { id: "cash", label: "Tunai (Cash)" },
  { id: "qris", label: "QRIS" },
  { id: "debit", label: "Kartu Debit / EDC" },
  { id: "transfer", label: "Transfer Bank" },
];

export default function PengaturanPage() {
  const { settings, updateSettings, simulateError, setSimulateError, pushToast } = usePos();
  const [form, setForm] = useState<StoreSettings>(settings);
  const [error, setError] = useState("");

  const toggleMethod = (method: PaymentMethod) => {
    setForm((prev) => {
      const exists = prev.enabledPaymentMethods.includes(method);
      const next = exists
        ? prev.enabledPaymentMethods.filter((m) => m !== method)
        : [...prev.enabledPaymentMethods, method];
      return { ...prev, enabledPaymentMethods: next };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = updateSettings(form);
    if (!res.ok) {
      setError(res.error ?? "Gagal menyimpan pengaturan.");
      return;
    }
    pushToast({
      type: "success",
      title: "Pengaturan disimpan",
      description: "Perubahan profil toko & aturan kasir diterapkan (Simulasi).",
    });
  };

  return (
    <AppShell title="Pengaturan Minimarket" navKey="pengaturan">
      <div className="max-w-3xl space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader
              title="Profil Minimarket & Struk"
              description="Informasi ini ditampilkan pada header aplikasi dan struk belanja."
            />
            <div className="p-5 space-y-4">
              <Input
                label="Nama Minimarket"
                value={form.storeName}
                onChange={(e) => setForm({ ...form, storeName: e.target.value })}
                required
              />
              <Input
                label="Alamat"
                value={form.storeAddress}
                onChange={(e) => setForm({ ...form, storeAddress: e.target.value })}
              />
              <Input
                label="No. Telepon"
                value={form.storePhone}
                onChange={(e) => setForm({ ...form, storePhone: e.target.value })}
              />
              <Input
                label="Catatan Footer Struk"
                value={form.receiptFooter}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
              />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Aturan Kasir & Pembayaran"
              description="Atur batas diskon per role dan metode pembayaran yang tersedia di POS."
            />
            <div className="p-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Maksimal Diskon Kasir (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={String(form.maxDiscountPercentKasir)}
                  onChange={(e) =>
                    setForm({ ...form, maxDiscountPercentKasir: Number(e.target.value) || 0 })
                  }
                />
                <Input
                  label="Maksimal Diskon Admin (%)"
                  type="number"
                  min={0}
                  max={100}
                  value={String(form.maxDiscountPercentAdmin)}
                  onChange={(e) =>
                    setForm({ ...form, maxDiscountPercentAdmin: Number(e.target.value) || 0 })
                  }
                />
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">Metode Pembayaran Aktif</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {ALL_METHODS.map((m) => (
                    <label
                      key={m.id}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-sm text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={form.enabledPaymentMethods.includes(m.id)}
                        onChange={() => toggleMethod(m.id)}
                        className="rounded border-slate-300 text-emerald-600"
                      />
                      <span>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.allowNegativeMarginWithWarning}
                  onChange={(e) =>
                    setForm({ ...form, allowNegativeMarginWithWarning: e.target.checked })
                  }
                  className="rounded border-slate-300 text-emerald-600"
                />
                <span>Izinkan simpan produk dengan harga jual di bawah modal (dengan peringatan)</span>
              </label>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end">
                <Button type="submit">Simpan Pengaturan</Button>
              </div>
            </div>
          </Card>
        </form>

        {/* QA Helper for Simulating Errors */}
        <Card>
          <CardHeader
            title="Simulasi Error (Untuk Pengujian QA)"
            description="Aktifkan untuk menguji tampilan error state pada POS & form tanpa backend."
          />
          <div className="p-5">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={simulateError}
                onChange={(e) => setSimulateError(e.target.checked)}
                className="rounded border-slate-300 text-red-600"
              />
              <span>Aktifkan simulasi gagal simpan / transaksi</span>
            </label>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
