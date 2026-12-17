"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CategoryPillItem {
  id: string;
  label: string;
  count: number;
}

export function CategoryPillRail({
  items,
  selectedId,
  onSelect,
}: {
  items: CategoryPillItem[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const railRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollBounds = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    updateScrollBounds();
    const ro = new ResizeObserver(updateScrollBounds);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items, updateScrollBounds]);

  useEffect(() => {
    const activeBtn = btnRefs.current[selectedId];
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [selectedId]);

  const scrollByAmount = (dir: -1 | 1) => {
    const el = railRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 180, behavior: "smooth" });
  };

  return (
    <div className="relative">
      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-white dark:from-slate-900 via-white/90 dark:via-slate-900/90 to-transparent pr-5">
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label="Geser kategori ke kiri"
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      <div
        ref={railRef}
        onScroll={updateScrollBounds}
        role="tablist"
        aria-label="Filter kategori produk"
        className="flex gap-2 overflow-x-auto scroll-smooth py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible"
      >
        {items.map((item) => {
          const active = selectedId === item.id;
          return (
            <button
              key={item.id}
              ref={(node) => {
                btnRefs.current[item.id] = node;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelect(item.id)}
              className={`min-h-11 sm:min-h-9 shrink-0 whitespace-nowrap rounded-full px-4 py-2 sm:py-1.5 text-xs font-semibold transition-transform duration-75 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer inline-flex items-center gap-1.5 ${
                active
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active
                    ? "bg-white/20 text-white"
                    : "bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}
              >
                {item.count}
              </span>
            </button>
          );
        })}
      </div>

      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-white dark:from-slate-900 via-white/90 dark:via-slate-900/90 to-transparent pl-5">
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label="Geser kategori ke kanan"
            className="pointer-events-auto flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700 active:scale-95 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
