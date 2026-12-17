"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ShieldCheck, Store } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { ROLE_LABELS } from "@/lib/permissions";
import { Role } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

const DEMO_ROLES: Array<{ role: Role; username: string; desc: string }> = [
  { role: "owner", username: "owner", desc: "Akses penuh seluruh modul, laporan, pengguna & pengaturan" },
  { role: "admin", username: "admin", desc: "Kelola produk, stok, pembelian, supplier, transaksi & laporan" },
  { role: "kasir", username: "kasir1", desc: "Layar POS kasir, cetak struk & daftar transaksi miliknya" },
  { role: "staff", username: "staff1", desc: "Cek produk/stok, penerimaan barang & penyesuaian stok" },
];

export default function LoginPage() {
  const router = useRouter();
  const { loginWithCredentials, settings, pushToast } = usePos();
  const [identifier, setIdentifier] = useState("owner");
  const [password, setPassword] = useState("password");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!identifier.trim() || !password.trim()) {
      setError("Username/email dan password wajib diisi.");
      return;
    }
    setLoading(true);
    const res = await loginWithCredentials(identifier, password);
    setLoading(false);
    if (!res.ok || !res.data) {
      setError(res.error ?? "Gagal masuk.");
      return;
    }
    pushToast({
      type: "success",
      title: `Selamat datang, ${res.data.name}`,
      description: `Masuk sebagai ${ROLE_LABELS[res.data.role]}`,
    });
    router.push(res.data.role === "kasir" ? "/pos" : "/dashboard");
  };

  const handleQuickDemo = async (role: Role, username: string) => {
    setError("");
    setLoading(true);
    const res = await loginWithCredentials(username, "password");
    setLoading(false);
    if (res.ok && res.data) {
      pushToast({
        type: "success",
        title: `Login Berhasil: ${ROLE_LABELS[role]}`,
        description: `Masuk sebagai ${res.data.name}`,
      });
      router.push(role === "kasir" ? "/pos" : "/dashboard");
    } else {
      setError(res.error ?? "Gagal masuk dengan akun seed.");
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div className="w-full max-w-4xl grid gap-5 md:grid-cols-2">
        {/* Login Form */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Store className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">{settings.storeName}</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">POS & Operasional Minimarket</p>
            </div>
          </div>

          <div className="mt-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Masuk ke Aplikasi</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Autentikasi terhubung ke REST API MinimartPOS.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <Input
              label="Username atau Email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Contoh: owner, admin, kasir1, staff1"
              required
            />
            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Password<span className="ml-1 text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password demo"
                  required
                  className="block w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 pl-3 pr-10 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/40"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Password bawaan akun seed: <code className="font-mono">password</code>
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" loading={loading}>
              Masuk
            </Button>
          </form>
        </div>

        {/* Quick Demo Role Switcher */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Login Cepat Akun Seed</h2>
              <Badge variant="success">Live API</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Klik salah satu role untuk langsung mencoba tampilan dan hak akses masing-masing pengguna.
            </p>

            <div className="mt-5 space-y-2.5">
              {DEMO_ROLES.map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleQuickDemo(item.role, item.username)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-left transition-colors hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {ROLE_LABELS[item.role]}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">@{item.username}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 p-3 text-xs text-slate-600 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>
              Seluruh transaksi, stok, dan pengaturan tersimpan langsung di database server melalui API.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
