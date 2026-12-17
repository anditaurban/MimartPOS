"use client";

import React from "react";
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from "lucide-react";
import { usePos } from "@/context/PosContext";
import { cn } from "@/lib/format";

export function ToastContainer() {
  const { toasts, dismissToast } = usePos();

  if (toasts.length === 0) return null;

  const styles = {
    success:
      "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-100",
    error:
      "border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/90 text-red-900 dark:text-red-100",
    warning:
      "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/90 text-amber-900 dark:text-amber-100",
    info:
      "border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/90 text-blue-900 dark:text-blue-100",
  };

  const icons = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />,
    error: <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0" />,
    warning: <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />,
    info: <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 shrink-0" />,
  };

  return (
    <div
      aria-live="polite"
      className="no-print fixed bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 left-4 right-4 sm:left-auto z-[60] flex sm:w-full sm:max-w-sm flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "flex items-start gap-3 rounded-xl border p-3.5 shadow-md",
            styles[t.type]
          )}
        >
          <div className="mt-0.5">{icons[t.type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.description && <p className="mt-0.5 text-xs opacity-90">{t.description}</p>}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            aria-label="Tutup notifikasi"
            className="rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
