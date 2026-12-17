"use client";

import React, { useMemo, useState } from "react";
import {
  Banknote,
  CreditCard,
  Minus,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingCart,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { usePos } from "@/context/PosContext";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { PaymentMethod, Product, Sale } from "@/types/pos";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dialog } from "@/components/ui/Dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryPillRail } from "@/components/pos/CategoryPillRail";

interface CartItem {
  productId: string;
  qty: number;
  discount: number;
}

const PAYMENT_META: Record<PaymentMethod, { label: string; icon: React.ReactNode }> = {
  cash: { label: "Tunai", icon: <Banknote className="h-4 w-4" /> },
  qris: { label: "QRIS", icon: <QrCode className="h-4 w-4" /> },
  debit: { label: "Debit", icon: <CreditCard className="h-4 w-4" /> },
  transfer: { label: "Transfer", icon: <Wallet className="h-4 w-4" /> },
};

export default function PosPage() {
  const {
    currentUser,
    products,
    categories,
    settings,
    completeSale,
    pushToast,
  } = usePos();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [txDiscountPercent, setTxDiscountPercent] = useState<string>("0");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    settings.enabledPaymentMethods[0] ?? "cash"
  );
  const [cashPaid, setCashPaid] = useState<string>("");
  const [paymentRef, setPaymentRef] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const categoryItems = useMemo(() => {
    const activeCats = categories.filter((c) => c.isActive);
    return [
      { id: "all", label: "Semua", count: activeProducts.length },
      ...activeCats.map((cat) => ({
        id: cat.id,
        label: cat.name,
        count: activeProducts.filter((p) => p.categoryId === cat.id).length,
      })),
    ];
  }, [categories, activeProducts]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const matchCat = selectedCategory === "all" || p.categoryId === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [activeProducts, search, selectedCategory]);

  const maxDiscountPct =
    currentUser?.role === "owner"
      ? 100
      : currentUser?.role === "admin"
      ? settings.maxDiscountPercentAdmin
      : settings.maxDiscountPercentKasir;

  const addToCart = (product: Product) => {
    setErrorMsg("");
    if (product.stock <= 0) {
      pushToast({
        type: "warning",
        title: "Stok habis",
        description: `${product.name} saat ini stoknya 0.`,
      });
      return;
    }

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === product.id);
      if (existing) {
        if (existing.qty + 1 > product.stock) {
          pushToast({
            type: "warning",
            title: "Stok tidak cukup",
            description: `Stok ${product.name} tersisa ${product.stock}.`,
          });
          return prev;
        }
        return prev.map((c) =>
          c.productId === product.id ? { ...c, qty: c.qty + 1 } : c
        );
      }
      return [...prev, { productId: product.id, qty: 1, discount: 0 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setErrorMsg("");
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    setCart((prev) =>
      prev
        .map((c) => {
          if (c.productId !== productId) return c;
          const nextQty = c.qty + delta;
          if (nextQty <= 0) return null;
          if (nextQty > product.stock) {
            pushToast({
              type: "warning",
              title: "Melebihi stok tersedia",
              description: `Maksimal ${product.stock} untuk ${product.name}.`,
            });
            return c;
          }
          return { ...c, qty: nextQty };
        })
        .filter((c): c is CartItem => c !== null)
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = activeProducts.find(
      (p) => p.barcode.toLowerCase() === q || p.sku.toLowerCase() === q
    );
    if (exact) {
      e.preventDefault();
      addToCart(exact);
      setSearch("");
    }
  };

  const cartDetails = useMemo(() => {
    return cart
      .map((item) => {
        const product = products.find((p) => p.id === item.productId);
        if (!product) return null;
        return {
          ...item,
          product,
          lineTotal: product.sellingPrice * item.qty - item.discount,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [cart, products]);

  const subtotal = cartDetails.reduce((acc, i) => acc + i.product.sellingPrice * i.qty, 0);
  const parsedPct = Math.max(0, Math.min(maxDiscountPct, Number(txDiscountPercent) || 0));
  const transactionDiscount = Math.round((subtotal * parsedPct) / 100);
  const total = Math.max(0, subtotal - transactionDiscount);
  const numericCash = Number(cashPaid.replace(/\D/g, "")) || 0;
  const changeAmount = paymentMethod === "cash" ? Math.max(0, numericCash - total) : 0;
  const isCashEnough = paymentMethod !== "cash" || numericCash >= total;

  const handleCheckout = async () => {
    setErrorMsg("");
    if (cartDetails.length === 0) {
      setErrorMsg("Keranjang masih kosong.");
      return;
    }
    if (paymentMethod === "cash" && numericCash < total) {
      setErrorMsg("Nominal tunai kurang dari total belanja.");
      return;
    }

    const res = await completeSale({
      items: cart.map((c) => ({ productId: c.productId, qty: c.qty, discount: c.discount })),
      transactionDiscount,
      paymentMethod,
      paidAmount: paymentMethod === "cash" ? numericCash : total,
      paymentReference: paymentMethod !== "cash" ? paymentRef : undefined,
    });

    if (!res.ok || !res.data) {
      setErrorMsg(res.error ?? "Gagal memproses transaksi.");
      pushToast({
        type: "error",
        title: "Transaksi gagal",
        description: res.error,
      });
      return;
    }

    pushToast({
      type: "success",
      title: "Transaksi berhasil",
      description: `Invoice ${res.data.invoiceNumber} telah disimpan ke server.`,
    });
    setReceiptSale(res.data);
    setCart([]);
    setTxDiscountPercent("0");
    setCashPaid("");
    setPaymentRef("");
  };

  return (
    <AppShell title="POS / Kasir" navKey="pos">
      <div className={`grid gap-5 lg:grid-cols-12 ${cartDetails.length > 0 ? "pb-16 lg:pb-0" : ""}`}>
        {/* Left Bento Area: Search + Category + Product Grid */}
        <div className="min-w-0 space-y-4 lg:col-span-7 xl:col-span-8">
          <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 sm:p-4 space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={handleBarcodeEnter}
                placeholder="Cari produk, SKU, atau barcode..."
                aria-label="Cari produk atau scan barcode"
                className="h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-100 dark:focus:ring-emerald-900/40"
              />
            </div>

            <CategoryPillRail
              items={categoryItems}
              selectedId={selectedCategory}
              onSelect={setSelectedCategory}
            />
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState
              title="Produk tidak ditemukan"
              description="Ubah kata kunci pencarian atau pilih kategori lain."
              action={
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("all");
                  }}
                >
                  Reset Filter
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-3">
              {filteredProducts.map((p) => {
                const inCart = cart.find((c) => c.productId === p.id)?.qty ?? 0;
                const outOfStock = p.stock <= 0;
                const lowStock = p.stock > 0 && p.stock <= p.minimumStock;

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => addToCart(p)}
                    className={`flex flex-col justify-between rounded-2xl border p-3 sm:p-4 text-left transition-transform duration-75 active:scale-[0.98] cursor-pointer ${
                      outOfStock
                        ? "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 opacity-50 cursor-not-allowed"
                        : inCart > 0
                        ? "border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30 shadow-xs"
                        : "border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-emerald-500 dark:hover:border-emerald-500"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5">
                        <span className="font-mono text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          {p.sku}
                        </span>
                        <Badge variant={outOfStock ? "danger" : lowStock ? "warning" : "neutral"}>
                          {outOfStock ? "Habis" : `${p.stock}`}
                        </Badge>
                      </div>
                      <h3 className="mt-1.5 sm:mt-2 line-clamp-2 text-xs sm:text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                        {p.name}
                      </h3>
                    </div>

                    <div className="mt-3 sm:mt-4 flex items-center justify-between gap-1">
                      <span className="text-sm sm:text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400 truncate">
                        {formatRupiah(p.sellingPrice)}
                      </span>
                      {inCart > 0 && (
                        <span className="shrink-0 rounded-lg bg-emerald-600 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                          {inCart}×
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating Mobile Quick Jump to Cart (sits above Bottom Tab Bar) */}
        {cartDetails.length > 0 && (
          <div className="no-print fixed inset-x-4 bottom-[calc(4.4rem+env(safe-area-inset-bottom,0px))] z-30 lg:hidden">
            <a
              href="#pos-cart"
              className="flex items-center justify-between rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-950/20 active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" />
                {cartDetails.reduce((a, b) => a + b.qty, 0)} item
              </span>
              <span className="tabular-nums">{formatRupiah(total)} · Bayar ↓</span>
            </a>
          </div>
        )}

        {/* Right Bento Panel: Cart & Checkout */}
        <div id="pos-cart" className="min-w-0 scroll-mt-20 lg:col-span-5 xl:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  Keranjang
                </h2>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-semibold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  Kosongkan
                </button>
              )}
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 px-5">
              {cartDetails.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada item. Pilih produk di sebelah kiri untuk memulai transaksi.
                </div>
              ) : (
                cartDetails.map((item) => (
                  <div key={item.productId} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {item.product.name}
                      </p>
                      <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatRupiah(item.product.sellingPrice)} × {item.qty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, -1)}
                        aria-label={`Kurangi ${item.product.name}`}
                        className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 cursor-pointer"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-sm font-semibold tabular-nums dark:text-slate-100">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, 1)}
                        aria-label={`Tambah ${item.product.name}`}
                        className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId)}
                        aria-label={`Hapus ${item.product.name}`}
                        className="flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-600 active:scale-95 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary & Payment */}
            <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 p-5 space-y-4 rounded-b-2xl">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupiah(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-slate-600 dark:text-slate-400">
                  <label htmlFor="tx-discount" className="text-xs">
                    Diskon (%) <span className="text-slate-400">maks {maxDiscountPct}%</span>
                  </label>
                  <input
                    id="tx-discount"
                    type="number"
                    min={0}
                    max={maxDiscountPct}
                    value={txDiscountPercent}
                    onChange={(e) => setTxDiscountPercent(e.target.value)}
                    disabled={cart.length === 0}
                    className="h-8 w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 text-right text-xs font-semibold tabular-nums text-slate-900 dark:text-slate-100"
                  />
                </div>
                {transactionDiscount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700 dark:text-emerald-400">
                    <span>Potongan Diskon</span>
                    <span className="tabular-nums">-{formatRupiah(transactionDiscount)}</span>
                  </div>
                )}
                <div className="flex items-baseline justify-between border-t border-slate-200 dark:border-slate-800 pt-2.5">
                  <span className="text-sm font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Total Bayar
                  </span>
                  <span className="text-2xl font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(total)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Metode Pembayaran
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {settings.enabledPaymentMethods.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors active:scale-[0.98] cursor-pointer ${
                        paymentMethod === m
                          ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                      }`}
                    >
                      {PAYMENT_META[m].icon}
                      {PAYMENT_META[m].label}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === "cash" ? (
                <div className="space-y-2">
                  <label htmlFor="cash-paid" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nominal Diterima (Tunai)
                  </label>
                  <input
                    id="cash-paid"
                    type="number"
                    min={0}
                    value={cashPaid}
                    onChange={(e) => setCashPaid(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-base font-bold tabular-nums text-slate-900 dark:text-slate-100 focus:border-emerald-600 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-1.5">
                    {[
                      { label: "Uang Pas", val: total },
                      { label: "20rb", val: 20000 },
                      { label: "50rb", val: 50000 },
                      { label: "100rb", val: 100000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={total === 0}
                        onClick={() => setCashPaid(String(preset.val))}
                        className="min-h-10 sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 sm:py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 disabled:opacity-50 cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between rounded-xl bg-white dark:bg-slate-800 px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Kembalian</span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatRupiah(changeAmount)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label htmlFor="pay-ref" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    No. Referensi (Opsional)
                  </label>
                  <input
                    id="pay-ref"
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Contoh: QRIS-12345"
                    className="h-10 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              )}

              {errorMsg && (
                <div className="rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 px-3 py-2 text-xs text-red-700 dark:text-red-300" role="alert">
                  {errorMsg}
                </div>
              )}

              <Button
                size="lg"
                className="w-full"
                disabled={cartDetails.length === 0 || !isCashEnough}
                onClick={handleCheckout}
              >
                Selesaikan Pembayaran
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Receipt Preview Dialog */}
      <Dialog
        open={Boolean(receiptSale)}
        onClose={() => setReceiptSale(null)}
        title="Struk Transaksi"
        description="Struk transaksi siap cetak"
        maxWidth="max-w-sm"
      >
        {receiptSale && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs text-slate-800 space-y-3">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <p className="text-sm font-bold">{settings.storeName}</p>
                <p>{settings.storeAddress}</p>
                <p>Telp: {settings.storePhone}</p>
              </div>
              <div className="space-y-0.5 text-[11px] border-b border-dashed border-slate-300 pb-2">
                <div className="flex justify-between">
                  <span>No:</span>
                  <span>{receiptSale.invoiceNumber}</span>
                </div>
                <div className="flex justify-between">
                  <span>Waktu:</span>
                  <span>{formatDateTime(receiptSale.soldAt)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kasir:</span>
                  <span>{receiptSale.cashierName}</span>
                </div>
              </div>
              <div className="space-y-1.5 border-b border-dashed border-slate-300 pb-2">
                {receiptSale.items.map((item) => (
                  <div key={item.id}>
                    <p className="font-semibold">{item.productName}</p>
                    <div className="flex justify-between text-[11px]">
                      <span>
                        {item.qty} x {formatRupiah(item.unitPrice)}
                      </span>
                      <span>{formatRupiah(item.lineTotal)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRupiah(receiptSale.subtotal)}</span>
                </div>
                {receiptSale.transactionDiscount > 0 && (
                  <div className="flex justify-between">
                    <span>Diskon</span>
                    <span>-{formatRupiah(receiptSale.transactionDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm pt-1">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptSale.total)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar ({receiptSale.paymentMethod.toUpperCase()})</span>
                  <span>{formatRupiah(receiptSale.paidAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Kembalian</span>
                  <span>{formatRupiah(receiptSale.changeAmount)}</span>
                </div>
              </div>
              <p className="border-t border-dashed border-slate-300 pt-3 text-center text-[11px]">
                {settings.receiptFooter}
              </p>
            </div>

            <div className="no-print flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                Cetak Struk
              </Button>
              <Button className="flex-1" onClick={() => setReceiptSale(null)}>
                Transaksi Baru
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </AppShell>
  );
}
