"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Store } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { ROLE_LABELS } from "@/lib/permissions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const router = useRouter();
  const { isHydrated, currentUser, loginWithCredentials, settings, pushToast } = usePos();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isHydrated && currentUser) {
      router.replace(currentUser.role === "kasir" ? "/pos" : "/dashboard");
    }
  }, [isHydrated, currentUser, router]);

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
    router.replace(res.data.role === "kasir" ? "/pos" : "/dashboard");
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-slate-950 px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {settings.storeName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              POS &amp; Operasional Minimarket
            </p>
          </div>
        </div>

        <div className="mt-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Masuk ke Aplikasi
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Masukkan username/email dan password akun Anda untuk melanjutkan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <Input
            label="Username atau Email"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Masukkan username atau email"
            autoComplete="username"
            required
          />
          <div className="space-y-1.5">
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Password<span className="ml-1 text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                autoComplete="current-password"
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
          </div>

          {error && (
            <div
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              role="alert"
            >
              {error}
            </div>
          )}

          <Button type="submit" className="w-full" loading={loading}>
            Masuk
          </Button>
        </form>
      </div>
    </div>
  );
}
