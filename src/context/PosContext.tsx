"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  INITIAL_CATEGORIES,
  INITIAL_PRODUCTS,
  INITIAL_PURCHASES,
  INITIAL_SALES,
  INITIAL_SETTINGS,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_SUPPLIERS,
  INITIAL_UNITS,
  INITIAL_USERS,
} from "@/data/mock-data";
import {
  Category,
  PaymentMethod,
  Product,
  Purchase,
  Role,
  Sale,
  SaleItem,
  StockAdjustmentReason,
  StockMovement,
  StoreSettings,
  Supplier,
  Unit,
  User,
} from "@/types/pos";

const STORAGE_KEY = "minimart_pos_demo_v1";
const THEME_STORAGE_KEY = "minimart_pos_theme";

export type ThemeMode = "light" | "dark";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info" | "warning";
  title: string;
  description?: string;
}

export interface CreateSaleInput {
  items: Array<{
    productId: string;
    qty: number;
    discount: number;
  }>;
  transactionDiscount: number;
  paymentMethod: PaymentMethod;
  paidAmount: number;
  paymentReference?: string;
}

export interface ActionResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface PersistedState {
  currentUserId: string | null;
  users: User[];
  categories: Category[];
  units: Unit[];
  products: Product[];
  suppliers: Supplier[];
  purchases: Purchase[];
  sales: Sale[];
  stockMovements: StockMovement[];
  settings: StoreSettings;
}

function getDefaultState(): PersistedState {
  return {
    currentUserId: "usr-1",
    users: INITIAL_USERS,
    categories: INITIAL_CATEGORIES,
    units: INITIAL_UNITS,
    products: INITIAL_PRODUCTS,
    suppliers: INITIAL_SUPPLIERS,
    purchases: INITIAL_PURCHASES,
    sales: INITIAL_SALES,
    stockMovements: INITIAL_STOCK_MOVEMENTS,
    settings: INITIAL_SETTINGS,
  };
}

interface PosContextValue {
  isHydrated: boolean;
  currentUser: User | null;
  users: User[];
  categories: Category[];
  units: Unit[];
  products: Product[];
  suppliers: Supplier[];
  purchases: Purchase[];
  sales: Sale[];
  stockMovements: StockMovement[];
  settings: StoreSettings;
  toasts: ToastMessage[];
  theme: ThemeMode;
  toggleTheme: () => void;
  simulateError: boolean;
  setSimulateError: (v: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  loginAsUser: (userId: string) => void;
  loginWithCredentials: (identifier: string, role?: Role) => ActionResult<User>;
  logout: () => void;
  resetDemoData: () => void;

  // Products & Categories
  saveProduct: (input: Omit<Product, "id"> & { id?: string }) => ActionResult<Product>;
  toggleProductStatus: (productId: string) => ActionResult;
  saveCategory: (input: Omit<Category, "id"> & { id?: string }) => ActionResult<Category>;
  toggleCategoryStatus: (categoryId: string) => ActionResult;

  // POS & Sales
  completeSale: (input: CreateSaleInput) => ActionResult<Sale>;
  refundSale: (saleId: string, reason: string, restock: boolean) => ActionResult<Sale>;

  // Inventory
  adjustStock: (
    productId: string,
    qtyChange: number,
    reason: StockAdjustmentReason,
    notes?: string
  ) => ActionResult;

  // Suppliers & Purchases
  saveSupplier: (input: Omit<Supplier, "id"> & { id?: string }) => ActionResult<Supplier>;
  createPurchase: (input: {
    supplierId: string;
    notes: string;
    discount: number;
    items: Array<{ productId: string; qtyOrdered: number; unitCost: number }>;
  }) => ActionResult<Purchase>;
  receivePurchase: (
    purchaseId: string,
    receivedMap: Record<string, number>
  ) => ActionResult<Purchase>;
  cancelPurchase: (purchaseId: string) => ActionResult;

  // Users & Settings
  saveUser: (input: Omit<User, "id" | "lastLoginAt"> & { id?: string }) => ActionResult<User>;
  toggleUserStatus: (userId: string) => ActionResult;
  updateSettings: (next: StoreSettings) => ActionResult;
}

const PosContext = createContext<PosContextValue | null>(null);

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(getDefaultState);
  const [isHydrated, setIsHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [simulateError, setSimulateError] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
    } catch {
      // Ignore theme storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === "light" ? "dark" : "light";
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // Ignore
      }
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (parsed && Array.isArray(parsed.products)) {
          setState(parsed);
        }
      }
    } catch {
      // Fallback to default state
    } finally {
      setIsHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors in demo
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [state, isHydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4000);
    },
    [dismissToast]
  );

  const currentUser = state.users.find((u) => u.id === state.currentUserId) ?? null;

  const loginAsUser = useCallback(
    (userId: string) => {
      setState((prev) => ({
        ...prev,
        currentUserId: userId,
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, lastLoginAt: new Date().toISOString() } : u
        ),
      }));
      const target = state.users.find((u) => u.id === userId);
      if (target) {
        pushToast({
          type: "info",
          title: `Masuk sebagai ${target.name}`,
          description: `Role aktif: ${target.role.toUpperCase()} (Mode Simulasi)`,
        });
      }
    },
    [pushToast, state.users]
  );

  const loginWithCredentials = useCallback(
    (identifier: string, role?: Role): ActionResult<User> => {
      const clean = identifier.trim().toLowerCase();
      const matched = state.users.find(
        (u) =>
          u.isActive &&
          (role
            ? u.role === role
            : u.username.toLowerCase() === clean || u.email.toLowerCase() === clean)
      );
      if (!matched) {
        return {
          ok: false,
          error: "Akun tidak ditemukan atau sedang nonaktif. Gunakan salah satu akun demo.",
        };
      }
      setState((prev) => ({
        ...prev,
        currentUserId: matched.id,
        users: prev.users.map((u) =>
          u.id === matched.id ? { ...u, lastLoginAt: new Date().toISOString() } : u
        ),
      }));
      return { ok: true, data: matched };
    },
    [state.users]
  );

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, currentUserId: null }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = getDefaultState();
    setState(fresh);
    window.localStorage.removeItem(STORAGE_KEY);
    pushToast({
      type: "info",
      title: "Data simulasi direset",
      description: "Seluruh data kembali ke kondisi awal demo.",
    });
  }, [pushToast]);

  const saveProduct = useCallback(
    (input: Omit<Product, "id"> & { id?: string }): ActionResult<Product> => {
      if (simulateError) {
        return { ok: false, error: "Simulasi error aktif: gagal menyimpan produk." };
      }
      const skuTrim = input.sku.trim().toUpperCase();
      const barcodeTrim = input.barcode.trim();
      if (!skuTrim || !input.name.trim()) {
        return { ok: false, error: "Nama produk dan SKU wajib diisi." };
      }
      if (input.costPrice < 0 || input.sellingPrice < 0 || input.stock < 0 || input.minimumStock < 0) {
        return { ok: false, error: "Harga dan stok tidak boleh bernilai negatif." };
      }
      const dupSku = state.products.find(
        (p) => p.sku.toUpperCase() === skuTrim && p.id !== input.id
      );
      if (dupSku) {
        return { ok: false, error: `SKU "${skuTrim}" sudah digunakan oleh ${dupSku.name}.` };
      }
      if (barcodeTrim) {
        const dupBarcode = state.products.find(
          (p) => p.barcode === barcodeTrim && p.id !== input.id
        );
        if (dupBarcode) {
          return {
            ok: false,
            error: `Barcode "${barcodeTrim}" sudah digunakan oleh ${dupBarcode.name}.`,
          };
        }
      }

      const saved: Product = {
        ...input,
        id: input.id ?? `prd-${Date.now()}`,
        sku: skuTrim,
        barcode: barcodeTrim,
        name: input.name.trim(),
      };

      setState((prev) => ({
        ...prev,
        products: input.id
          ? prev.products.map((p) => (p.id === input.id ? saved : p))
          : [saved, ...prev.products],
      }));
      return { ok: true, data: saved };
    },
    [simulateError, state.products]
  );

  const toggleProductStatus = useCallback(
    (productId: string): ActionResult => {
      const prevProduct = state.products.find((p) => p.id === productId);
      // Optimistic update
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, isActive: !p.isActive } : p
        ),
      }));

      if (simulateError && prevProduct) {
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            products: prev.products.map((p) =>
              p.id === productId ? { ...p, isActive: prevProduct.isActive } : p
            ),
          }));
          pushToast({
            type: "error",
            title: "Gagal mengubah status (Rollback)",
            description: `Status ${prevProduct.name} dikembalikan karena simulasi error aktif.`,
          });
        }, 350);
      }
      return { ok: true };
    },
    [pushToast, simulateError, state.products]
  );

  const saveCategory = useCallback(
    (input: Omit<Category, "id"> & { id?: string }): ActionResult<Category> => {
      if (!input.name.trim()) {
        return { ok: false, error: "Nama kategori wajib diisi." };
      }
      const dup = state.categories.find(
        (c) => c.name.toLowerCase() === input.name.trim().toLowerCase() && c.id !== input.id
      );
      if (dup) {
        return { ok: false, error: "Nama kategori sudah ada." };
      }
      const saved: Category = {
        ...input,
        id: input.id ?? `cat-${Date.now()}`,
        name: input.name.trim(),
        description: input.description.trim(),
      };
      setState((prev) => ({
        ...prev,
        categories: input.id
          ? prev.categories.map((c) => (c.id === input.id ? saved : c))
          : [...prev.categories, saved],
      }));
      return { ok: true, data: saved };
    },
    [state.categories]
  );

  const toggleCategoryStatus = useCallback(
    (categoryId: string): ActionResult => {
      const prevCat = state.categories.find((c) => c.id === categoryId);
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId ? { ...c, isActive: !c.isActive } : c
        ),
      }));
      if (simulateError && prevCat) {
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            categories: prev.categories.map((c) =>
              c.id === categoryId ? { ...c, isActive: prevCat.isActive } : c
            ),
          }));
          pushToast({
            type: "error",
            title: "Gagal mengubah kategori (Rollback)",
            description: `Status ${prevCat.name} dikembalikan.`,
          });
        }, 350);
      }
      return { ok: true };
    },
    [pushToast, simulateError, state.categories]
  );

  const completeSale = useCallback(
    (input: CreateSaleInput): ActionResult<Sale> => {
      if (simulateError) {
        return {
          ok: false,
          error: "Simulasi error transaksi: koneksi terputus. Keranjang Anda tetap dipertahankan.",
        };
      }
      if (!currentUser) {
        return { ok: false, error: "Sesi pengguna tidak ditemukan." };
      }
      if (input.items.length === 0) {
        return { ok: false, error: "Keranjang masih kosong." };
      }

      const saleItems: SaleItem[] = [];
      let subtotal = 0;
      let itemDiscountTotal = 0;

      for (const item of input.items) {
        if (item.qty <= 0) {
          return { ok: false, error: "Kuantitas item harus lebih dari 0." };
        }
        const product = state.products.find((p) => p.id === item.productId);
        if (!product || !product.isActive) {
          return { ok: false, error: "Produk tidak ditemukan atau nonaktif." };
        }
        if (product.stock < item.qty) {
          return {
            ok: false,
            error: `Stok "${product.name}" tidak mencukupi (sisa ${product.stock}).`,
          };
        }
        const rawLine = product.sellingPrice * item.qty;
        const safeDiscount = Math.max(0, Math.min(item.discount, rawLine));
        const lineTotal = rawLine - safeDiscount;
        subtotal += rawLine;
        itemDiscountTotal += safeDiscount;

        saleItems.push({
          id: `si-${Date.now()}-${product.id}`,
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          qty: item.qty,
          unitPrice: product.sellingPrice,
          costPrice: product.costPrice,
          discount: safeDiscount,
          lineTotal,
        });
      }

      const txDiscount = Math.max(0, Math.min(input.transactionDiscount, subtotal - itemDiscountTotal));
      const total = Math.max(0, subtotal - itemDiscountTotal - txDiscount);

      if (input.paymentMethod === "cash" && input.paidAmount < total) {
        return { ok: false, error: "Nominal pembayaran tunai kurang dari total belanja." };
      }

      const paidAmount = input.paymentMethod === "cash" ? input.paidAmount : total;
      const changeAmount = input.paymentMethod === "cash" ? paidAmount - total : 0;
      const nowIso = new Date().toISOString();
      const seq = String(state.sales.length + 1).padStart(3, "0");
      const dateStr = nowIso.slice(0, 10).replace(/-/g, "");
      const invoiceNumber = `INV-${dateStr}-${seq}`;

      const newSale: Sale = {
        id: `sal-${Date.now()}`,
        invoiceNumber,
        cashierId: currentUser.id,
        cashierName: currentUser.name,
        subtotal,
        itemDiscountTotal,
        transactionDiscount: txDiscount,
        total,
        paidAmount,
        changeAmount,
        paymentMethod: input.paymentMethod,
        paymentReference: input.paymentReference?.trim() || undefined,
        status: "completed",
        soldAt: nowIso,
        items: saleItems,
      };

      const newMovements: StockMovement[] = [];
      const updatedProducts = state.products.map((p) => {
        const sold = saleItems.find((si) => si.productId === p.id);
        if (!sold) return p;
        const stockAfter = p.stock - sold.qty;
        newMovements.push({
          id: `sm-${Date.now()}-${p.id}`,
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          movementType: "sale",
          qtyChange: -sold.qty,
          stockBefore: p.stock,
          stockAfter,
          referenceNumber: invoiceNumber,
          reason: "Penjualan kasir",
          createdBy: currentUser.name,
          createdAt: nowIso,
        });
        return { ...p, stock: stockAfter, hasTransactions: true };
      });

      setState((prev) => ({
        ...prev,
        products: updatedProducts,
        sales: [newSale, ...prev.sales],
        stockMovements: [...newMovements, ...prev.stockMovements],
      }));

      return { ok: true, data: newSale };
    },
    [currentUser, simulateError, state.products, state.sales.length]
  );

  const refundSale = useCallback(
    (saleId: string, reason: string, restock: boolean): ActionResult<Sale> => {
      if (!currentUser) return { ok: false, error: "Sesi pengguna tidak ditemukan." };
      if (!reason.trim()) return { ok: false, error: "Alasan refund wajib diisi." };

      const target = state.sales.find((s) => s.id === saleId);
      if (!target) return { ok: false, error: "Transaksi tidak ditemukan." };
      if (target.status === "refunded") {
        return { ok: false, error: "Transaksi ini sudah pernah di-refund." };
      }

      const nowIso = new Date().toISOString();
      const updatedSale: Sale = {
        ...target,
        status: "refunded",
        refundReason: reason.trim(),
        refundedAt: nowIso,
        refundedBy: currentUser.name,
      };

      const newMovements: StockMovement[] = [];
      const updatedProducts = restock
        ? state.products.map((p) => {
            const item = target.items.find((si) => si.productId === p.id);
            if (!item) return p;
            const stockAfter = p.stock + item.qty;
            newMovements.push({
              id: `sm-ref-${Date.now()}-${p.id}`,
              productId: p.id,
              productName: p.name,
              sku: p.sku,
              movementType: "refund_in",
              qtyChange: item.qty,
              stockBefore: p.stock,
              stockAfter,
              referenceNumber: target.invoiceNumber,
              reason: `Refund: ${reason.trim()}`,
              createdBy: currentUser.name,
              createdAt: nowIso,
            });
            return { ...p, stock: stockAfter };
          })
        : state.products;

      setState((prev) => ({
        ...prev,
        sales: prev.sales.map((s) => (s.id === saleId ? updatedSale : s)),
        products: updatedProducts,
        stockMovements: [...newMovements, ...prev.stockMovements],
      }));

      return { ok: true, data: updatedSale };
    },
    [currentUser, state.products, state.sales]
  );

  const adjustStock = useCallback(
    (
      productId: string,
      qtyChange: number,
      reason: StockAdjustmentReason,
      notes?: string
    ): ActionResult => {
      if (!currentUser) return { ok: false, error: "Sesi tidak valid." };
      if (qtyChange === 0) return { ok: false, error: "Jumlah penyesuaian tidak boleh 0." };

      const product = state.products.find((p) => p.id === productId);
      if (!product) return { ok: false, error: "Produk tidak ditemukan." };

      const stockAfter = product.stock + qtyChange;
      if (stockAfter < 0) {
        return {
          ok: false,
          error: `Stok akhir tidak boleh negatif (stok saat ini ${product.stock}).`,
        };
      }

      const nowIso = new Date().toISOString();
      const movement: StockMovement = {
        id: `sm-adj-${Date.now()}`,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        movementType: qtyChange > 0 ? "adjustment_in" : "adjustment_out",
        qtyChange,
        stockBefore: product.stock,
        stockAfter,
        referenceNumber: `ADJ-${nowIso.slice(0, 10).replace(/-/g, "")}`,
        reason: notes?.trim() ? `${reason} (${notes.trim()})` : reason,
        createdBy: currentUser.name,
        createdAt: nowIso,
      };

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, stock: stockAfter } : p
        ),
        stockMovements: [movement, ...prev.stockMovements],
      }));

      return { ok: true };
    },
    [currentUser, state.products]
  );

  const saveSupplier = useCallback(
    (input: Omit<Supplier, "id"> & { id?: string }): ActionResult<Supplier> => {
      if (!input.name.trim() || !input.phone.trim()) {
        return { ok: false, error: "Nama supplier dan nomor telepon wajib diisi." };
      }
      const saved: Supplier = {
        ...input,
        id: input.id ?? `sup-${Date.now()}`,
        name: input.name.trim(),
      };
      setState((prev) => ({
        ...prev,
        suppliers: input.id
          ? prev.suppliers.map((s) => (s.id === input.id ? saved : s))
          : [saved, ...prev.suppliers],
      }));
      return { ok: true, data: saved };
    },
    []
  );

  const createPurchase = useCallback(
    (input: {
      supplierId: string;
      notes: string;
      discount: number;
      items: Array<{ productId: string; qtyOrdered: number; unitCost: number }>;
    }): ActionResult<Purchase> => {
      if (!currentUser) return { ok: false, error: "Sesi tidak valid." };
      const supplier = state.suppliers.find((s) => s.id === input.supplierId);
      if (!supplier) return { ok: false, error: "Pilih supplier terlebih dahulu." };
      if (input.items.length === 0) return { ok: false, error: "Minimal satu produk harus ditambahkan." };

      const purchaseItems = input.items.map((item, idx) => {
        const p = state.products.find((pr) => pr.id === item.productId)!;
        return {
          id: `poi-${Date.now()}-${idx}`,
          productId: p.id,
          productName: p.name,
          sku: p.sku,
          qtyOrdered: item.qtyOrdered,
          qtyReceived: 0,
          unitCost: item.unitCost,
          lineTotal: item.qtyOrdered * item.unitCost,
        };
      });

      const subtotal = purchaseItems.reduce((acc, i) => acc + i.lineTotal, 0);
      const total = Math.max(0, subtotal - input.discount);
      const nowIso = new Date().toISOString();
      const seq = String(state.purchases.length + 1).padStart(3, "0");

      const newPurchase: Purchase = {
        id: `po-${Date.now()}`,
        purchaseNumber: `PO-${nowIso.slice(0, 7).replace("-", "")}-${seq}`,
        supplierId: supplier.id,
        supplierName: supplier.name,
        status: "draft",
        subtotal,
        discount: input.discount,
        total,
        notes: input.notes.trim(),
        createdBy: currentUser.name,
        createdAt: nowIso,
        updatedAt: nowIso,
        items: purchaseItems,
      };

      setState((prev) => ({
        ...prev,
        purchases: [newPurchase, ...prev.purchases],
      }));
      return { ok: true, data: newPurchase };
    },
    [currentUser, state.products, state.purchases.length, state.suppliers]
  );

  const receivePurchase = useCallback(
    (purchaseId: string, receivedMap: Record<string, number>): ActionResult<Purchase> => {
      if (!currentUser) return { ok: false, error: "Sesi tidak valid." };
      const purchase = state.purchases.find((p) => p.id === purchaseId);
      if (!purchase) return { ok: false, error: "Pembelian tidak ditemukan." };
      if (purchase.status === "completed" || purchase.status === "cancelled") {
        return { ok: false, error: "Pembelian ini tidak dapat menerima barang lagi." };
      }

      let totalNewlyReceived = 0;
      const nowIso = new Date().toISOString();
      const newMovements: StockMovement[] = [];
      let updatedProducts = [...state.products];

      const updatedItems = purchase.items.map((item) => {
        const addQty = Math.max(0, receivedMap[item.id] ?? 0);
        const remaining = item.qtyOrdered - item.qtyReceived;
        const safeAdd = Math.min(addQty, remaining);
        if (safeAdd > 0) {
          totalNewlyReceived += safeAdd;
          updatedProducts = updatedProducts.map((p) => {
            if (p.id !== item.productId) return p;
            const stockAfter = p.stock + safeAdd;
            newMovements.push({
              id: `sm-po-${Date.now()}-${p.id}`,
              productId: p.id,
              productName: p.name,
              sku: p.sku,
              movementType: "purchase_receive",
              qtyChange: safeAdd,
              stockBefore: p.stock,
              stockAfter,
              referenceNumber: purchase.purchaseNumber,
              reason: `Penerimaan dari ${purchase.supplierName}`,
              createdBy: currentUser.name,
              createdAt: nowIso,
            });
            return { ...p, stock: stockAfter, costPrice: item.unitCost };
          });
        }
        return { ...item, qtyReceived: item.qtyReceived + safeAdd };
      });

      if (totalNewlyReceived === 0) {
        return { ok: false, error: "Masukkan minimal 1 kuantitas barang yang diterima." };
      }

      const allDone = updatedItems.every((i) => i.qtyReceived >= i.qtyOrdered);
      const updatedPurchase: Purchase = {
        ...purchase,
        status: allDone ? "completed" : "partial",
        updatedAt: nowIso,
        items: updatedItems,
      };

      setState((prev) => ({
        ...prev,
        purchases: prev.purchases.map((p) => (p.id === purchaseId ? updatedPurchase : p)),
        products: updatedProducts,
        stockMovements: [...newMovements, ...prev.stockMovements],
      }));

      return { ok: true, data: updatedPurchase };
    },
    [currentUser, state.products, state.purchases]
  );

  const cancelPurchase = useCallback((purchaseId: string): ActionResult => {
    setState((prev) => ({
      ...prev,
      purchases: prev.purchases.map((p) =>
        p.id === purchaseId ? { ...p, status: "cancelled", updatedAt: new Date().toISOString() } : p
      ),
    }));
    return { ok: true };
  }, []);

  const saveUser = useCallback(
    (input: Omit<User, "id" | "lastLoginAt"> & { id?: string }): ActionResult<User> => {
      if (!input.name.trim() || !input.username.trim() || !input.email.trim()) {
        return { ok: false, error: "Nama, username, dan email wajib diisi." };
      }
      const dup = state.users.find(
        (u) =>
          (u.username.toLowerCase() === input.username.trim().toLowerCase() ||
            u.email.toLowerCase() === input.email.trim().toLowerCase()) &&
          u.id !== input.id
      );
      if (dup) {
        return { ok: false, error: "Username atau email sudah digunakan." };
      }
      const saved: User = {
        ...input,
        id: input.id ?? `usr-${Date.now()}`,
        name: input.name.trim(),
        username: input.username.trim().toLowerCase(),
        email: input.email.trim().toLowerCase(),
        lastLoginAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        users: input.id
          ? prev.users.map((u) => (u.id === input.id ? saved : u))
          : [...prev.users, saved],
      }));
      return { ok: true, data: saved };
    },
    [state.users]
  );

  const toggleUserStatus = useCallback(
    (userId: string): ActionResult => {
      const prevUser = state.users.find((u) => u.id === userId);
      setState((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, isActive: !u.isActive } : u)),
      }));
      if (simulateError && prevUser) {
        setTimeout(() => {
          setState((prev) => ({
            ...prev,
            users: prev.users.map((u) =>
              u.id === userId ? { ...u, isActive: prevUser.isActive } : u
            ),
          }));
          pushToast({
            type: "error",
            title: "Gagal mengubah status pengguna (Rollback)",
            description: `Status ${prevUser.name} dikembalikan.`,
          });
        }, 350);
      }
      return { ok: true };
    },
    [pushToast, simulateError, state.users]
  );

  const updateSettings = useCallback((next: StoreSettings): ActionResult => {
    if (!next.storeName.trim()) {
      return { ok: false, error: "Nama minimarket wajib diisi." };
    }
    if (next.enabledPaymentMethods.length === 0) {
      return { ok: false, error: "Minimal satu metode pembayaran harus diaktifkan." };
    }
    setState((prev) => ({ ...prev, settings: next }));
    return { ok: true };
  }, []);

  const contextValue = useMemo<PosContextValue>(
    () => ({
      isHydrated,
      currentUser,
      users: state.users,
      categories: state.categories,
      units: state.units,
      products: state.products,
      suppliers: state.suppliers,
      purchases: state.purchases,
      sales: state.sales,
      stockMovements: state.stockMovements,
      settings: state.settings,
      toasts,
      theme,
      toggleTheme,
      simulateError,
      setSimulateError,
      pushToast,
      dismissToast,
      loginAsUser,
      loginWithCredentials,
      logout,
      resetDemoData,
      saveProduct,
      toggleProductStatus,
      saveCategory,
      toggleCategoryStatus,
      completeSale,
      refundSale,
      adjustStock,
      saveSupplier,
      createPurchase,
      receivePurchase,
      cancelPurchase,
      saveUser,
      toggleUserStatus,
      updateSettings,
    }),
    [
      isHydrated,
      currentUser,
      state,
      toasts,
      theme,
      toggleTheme,
      simulateError,
      pushToast,
      dismissToast,
      loginAsUser,
      loginWithCredentials,
      logout,
      resetDemoData,
      saveProduct,
      toggleProductStatus,
      saveCategory,
      toggleCategoryStatus,
      completeSale,
      refundSale,
      adjustStock,
      saveSupplier,
      createPurchase,
      receivePurchase,
      cancelPurchase,
      saveUser,
      toggleUserStatus,
      updateSettings,
    ]
  );

  return <PosContext.Provider value={contextValue}>{children}</PosContext.Provider>;
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error("usePos must be used within PosProvider");
  return ctx;
}
