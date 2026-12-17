import React from "react";
import { cn } from "@/lib/format";

export function StatCard({
  label,
  value,
  subtext,
  icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  subtext?: string;
  icon?: React.ReactNode;
  tone?: "neutral" | "success" | "warning" | "danger";
}) {
  const iconTone: Record<string, string> = {
    neutral: "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200",
    success: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400",
    warning: "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400",
    danger: "bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-400",
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-slate-50">{value}</p>
          {subtext && <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{subtext}</p>}
        </div>
        {icon && (
          <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", iconTone[tone])}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}
