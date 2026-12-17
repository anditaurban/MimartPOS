"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ApiError,
  apiFetch,
  getStoredToken,
  setOnUnauthorized,
  setStoredToken,
} from "@/lib/api";
import {
  Category,
  PaymentMethod,
  Product,
  Purchase,
  PurchaseItem,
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

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "MinimartPOS",
  storeAddress: "",
  storePhone: "",
  receiptFooter: "",
  maxDiscountPercentKasir: 0,
  maxDiscountPercentAdmin: 0,
  allowNegativeMarginWithWarning: false,
  enabledPaymentMethods: ["cash", "qris", "debit", "transfer"],
};

function mapUser(raw: Record<string, unknown>): User {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    username: String(raw.username ?? ""),
    email: String(raw.email ?? ""),
    role: (raw.role as Role) ?? "kasir",
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    lastLoginAt: String(raw.lastLoginAt ?? raw.createdAt ?? new Date().toISOString()),
  };
}

function mapCategory(raw: Record<string, unknown>): Category {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    description: String(raw.description ?? ""),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
  };
}

function mapUnit(raw: Record<string, unknown>): Unit {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    abbreviation: String(raw.abbreviation ?? ""),
  };
}

function mapProduct(raw: Record<string, unknown>): Product {
  return {
    id: String(raw.id),
    sku: String(raw.sku ?? ""),
    barcode: String(raw.barcode ?? ""),
    name: String(raw.name ?? ""),
    categoryId: String(raw.categoryId ?? ""),
    unitId: String(raw.unitId ?? ""),
    costPrice: Number(raw.costPrice ?? 0),
    sellingPrice: Number(raw.sellingPrice ?? 0),
    stock: Number(raw.stock ?? 0),
    minimumStock: Number(raw.minimumStock ?? 0),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    hasTransactions: Boolean(raw.hasTransactions),
  };
}

function mapSupplier(raw: Record<string, unknown>): Supplier {
  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    contactName: String(raw.contactName ?? ""),
    phone: String(raw.phone ?? ""),
    email: String(raw.email ?? ""),
    address: String(raw.address ?? ""),
    notes: String(raw.notes ?? ""),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
  };
}

function mapPurchaseItem(raw: Record<string, unknown>): PurchaseItem {
  return {
    id: String(raw.id),
    productId: String(raw.productId ?? ""),
    productName: String(raw.productName ?? ""),
    sku: String(raw.sku ?? ""),
    qtyOrdered: Number(raw.qtyOrdered ?? 0),
    qtyReceived: Number(raw.qtyReceived ?? 0),
    unitCost: Number(raw.unitCost ?? 0),
    lineTotal: Number(raw.lineTotal ?? 0),
  };
}

function mapPurchase(raw: Record<string, unknown>): Purchase {
  const items = Array.isArray(raw.items)
    ? (raw.items as Record<string, unknown>[]).map(mapPurchaseItem)
    : [];
  return {
    id: String(raw.id),
    purchaseNumber: String(raw.purchaseNumber ?? ""),
    supplierId: String(raw.supplierId ?? ""),
    supplierName: String(raw.supplierName ?? ""),
    status: (raw.status as Purchase["status"]) ?? "draft",
    subtotal: Number(raw.subtotal ?? 0),
    discount: Number(raw.discount ?? 0),
    total: Number(raw.total ?? 0),
    notes: String(raw.notes ?? ""),
    createdBy: String(raw.createdBy ?? ""),
    createdAt: String(raw.createdAt ?? ""),
    updatedAt: String(raw.updatedAt ?? raw.createdAt ?? ""),
    items,
  };
}

function mapSaleItem(raw: Record<string, unknown>): SaleItem {
  return {
    id: String(raw.id),
    productId: String(raw.productId ?? ""),
    productName: String(raw.productName ?? ""),
    sku: String(raw.sku ?? ""),
    qty: Number(raw.qty ?? 0),
    unitPrice: Number(raw.unitPrice ?? 0),
    costPrice: Number(raw.costPrice ?? 0),
    discount: Number(raw.discount ?? 0),
    lineTotal: Number(raw.lineTotal ?? 0),
  };
}

function mapSale(raw: Record<string, unknown>): Sale {
  const items = Array.isArray(raw.items)
    ? (raw.items as Record<string, unknown>[]).map(mapSaleItem)
    : [];
  return {
    id: String(raw.id),
    invoiceNumber: String(raw.invoiceNumber ?? ""),
    cashierId: String(raw.cashierId ?? ""),
    cashierName: String(raw.cashierName ?? ""),
    subtotal: Number(raw.subtotal ?? 0),
    itemDiscountTotal: Number(raw.itemDiscountTotal ?? 0),
    transactionDiscount: Number(raw.transactionDiscount ?? 0),
    total: Number(raw.total ?? 0),
    paidAmount: Number(raw.paidAmount ?? 0),
    changeAmount: Number(raw.changeAmount ?? 0),
    paymentMethod: (raw.paymentMethod as PaymentMethod) ?? "cash",
    paymentReference: raw.paymentReference ? String(raw.paymentReference) : undefined,
    status: (raw.status as Sale["status"]) ?? "completed",
    refundReason: raw.refundReason ? String(raw.refundReason) : undefined,
    refundedAt: raw.refundedAt ? String(raw.refundedAt) : undefined,
    refundedBy: raw.refundedBy ? String(raw.refundedBy) : undefined,
    soldAt: String(raw.soldAt ?? ""),
    items,
  };
}

function mapStockMovement(raw: Record<string, unknown>): StockMovement {
  const refType = raw.referenceType ? String(raw.referenceType).toUpperCase() : "";
  const refId = raw.referenceId ? String(raw.referenceId) : "";
  const referenceNumber = raw.referenceNumber
    ? String(raw.referenceNumber)
    : refType && refId
    ? `${refType} #${refId}`
    : "-";

  return {
    id: String(raw.id),
    productId: String(raw.productId ?? ""),
    productName: String(raw.productName ?? ""),
    sku: String(raw.sku ?? ""),
    movementType: (raw.movementType as StockMovement["movementType"]) ?? "adjustment_in",
    qtyChange: Number(raw.qtyChange ?? 0),
    stockBefore: Number(raw.stockBefore ?? 0),
    stockAfter: Number(raw.stockAfter ?? 0),
    referenceNumber,
    reason: String(raw.reason ?? ""),
    createdBy: String(raw.createdBy ?? ""),
    createdAt: String(raw.createdAt ?? ""),
  };
}

function getErrorMessage(err: unknown, fallback = "Terjadi kesalahan pada server."): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}

interface PosContextValue {
  isHydrated: boolean;
  isLoadingData: boolean;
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
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
  loginWithCredentials: (
    identifier: string,
    password: string
  ) => Promise<ActionResult<User>>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;

  // Products & Categories
  saveProduct: (
    input: Omit<Product, "id"> & { id?: string }
  ) => Promise<ActionResult<Product>>;
  toggleProductStatus: (productId: string) => Promise<ActionResult>;
  saveCategory: (
    input: Omit<Category, "id"> & { id?: string }
  ) => Promise<ActionResult<Category>>;
  toggleCategoryStatus: (categoryId: string) => Promise<ActionResult>;

  // POS & Sales
  completeSale: (input: CreateSaleInput) => Promise<ActionResult<Sale>>;
  refundSale: (
    saleId: string,
    reason: string,
    restock: boolean
  ) => Promise<ActionResult<Sale>>;
  fetchSaleDetail: (saleId: string) => Promise<Sale | null>;
  reprintReceipt: (saleId: string) => Promise<ActionResult>;

  // Inventory
  adjustStock: (
    productId: string,
    qtyChange: number,
    reason: StockAdjustmentReason,
    notes?: string
  ) => Promise<ActionResult>;

  // Suppliers & Purchases
  saveSupplier: (
    input: Omit<Supplier, "id"> & { id?: string }
  ) => Promise<ActionResult<Supplier>>;
  createPurchase: (input: {
    supplierId: string;
    notes: string;
    discount: number;
    items: Array<{ productId: string; qtyOrdered: number; unitCost: number }>;
  }) => Promise<ActionResult<Purchase>>;
  receivePurchase: (
    purchaseId: string,
    receivedMap: Record<string, number>
  ) => Promise<ActionResult<Purchase>>;
  fetchPurchaseDetail: (purchaseId: string) => Promise<Purchase | null>;

  // Users & Settings
  saveUser: (
    input: Omit<User, "id" | "lastLoginAt"> & { id?: string; password?: string }
  ) => Promise<ActionResult<User>>;
  toggleUserStatus: (userId: string) => Promise<ActionResult>;
  updateSettings: (next: StoreSettings) => Promise<ActionResult>;
}

const PosContext = createContext<PosContextValue | null>(null);

export function PosProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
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

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearSessionState = useCallback(() => {
    setCurrentUser(null);
    setUsers([]);
    setCategories([]);
    setUnits([]);
    setProducts([]);
    setSuppliers([]);
    setPurchases([]);
    setSales([]);
    setStockMovements([]);
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const loadRoleData = useCallback(async (role: Role) => {
    setIsLoadingData(true);
    try {
      const tasks: Promise<void>[] = [
        apiFetch<{ data: Record<string, unknown>[] }>("/categories").then((res) =>
          setCategories((res.data ?? []).map(mapCategory))
        ),
        apiFetch<{ data: Record<string, unknown>[] }>("/units").then((res) =>
          setUnits((res.data ?? []).map(mapUnit))
        ),
        apiFetch<{ data: Record<string, unknown> }>("/settings").then((res) => {
          if (res.data) {
            setSettings({
              ...DEFAULT_SETTINGS,
              ...(res.data as Partial<StoreSettings>),
            });
          }
        }),
      ];

      if (role === "kasir") {
        tasks.push(
          apiFetch<{ data: Record<string, unknown>[] }>("/pos/products").then((res) =>
            setProducts((res.data ?? []).map(mapProduct))
          ),
          apiFetch<{ data: Record<string, unknown>[] }>("/sales?limit=100").then((res) =>
            setSales((res.data ?? []).map(mapSale))
          )
        );
      } else {
        tasks.push(
          apiFetch<{ data: Record<string, unknown>[] }>("/products?limit=100").then((res) =>
            setProducts((res.data ?? []).map(mapProduct))
          ),
          apiFetch<{ data: Record<string, unknown>[] }>(
            "/inventory/movements?limit=100"
          ).then((res) => setStockMovements((res.data ?? []).map(mapStockMovement))),
          apiFetch<{ data: Record<string, unknown>[] }>("/suppliers").then((res) =>
            setSuppliers((res.data ?? []).map(mapSupplier))
          ),
          apiFetch<{ data: Record<string, unknown>[] }>("/purchases?limit=100").then(
            async (res) => {
              const list = (res.data ?? []).map(mapPurchase);
              const detailed = await Promise.all(
                list.map(async (po) => {
                  try {
                    const detailRes = await apiFetch<{ data: Record<string, unknown> }>(
                      `/purchases/${po.id}`
                    );
                    return detailRes.data ? mapPurchase(detailRes.data) : po;
                  } catch {
                    return po;
                  }
                })
              );
              setPurchases(detailed);
            }
          )
        );
      }

      if (role === "owner" || role === "admin") {
        tasks.push(
          apiFetch<{ data: Record<string, unknown>[] }>("/sales?limit=100").then((res) =>
            setSales((res.data ?? []).map(mapSale))
          ),
          apiFetch<{ data: Record<string, unknown>[] }>("/users").then((res) =>
            setUsers((res.data ?? []).map(mapUser))
          )
        );
      }

      await Promise.allSettled(tasks);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      clearSessionState();
    });
    return () => setOnUnauthorized(null);
  }, [clearSessionState]);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsHydrated(true);
        return;
      }

      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>("/auth/me", {
          skipAuthRedirect: true,
        });
        if (!active) return;
        const user = mapUser(res.data);
        setCurrentUser(user);
        setIsHydrated(true);
        await loadRoleData(user.role);
      } catch {
        setStoredToken(null);
        if (active) {
          clearSessionState();
          setIsHydrated(true);
        }
      }
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, [clearSessionState, loadRoleData]);

  const refreshData = useCallback(async () => {
    if (!currentUser) return;
    await loadRoleData(currentUser.role);
  }, [currentUser, loadRoleData]);

  const loginWithCredentials = useCallback(
    async (identifier: string, password: string): Promise<ActionResult<User>> => {
      const cleanId = identifier.trim();
      if (!cleanId || !password) {
        return { ok: false, error: "Username/email dan password wajib diisi." };
      }
      try {
        const res = await apiFetch<{
          data: { token: string; user: Record<string, unknown> };
        }>("/auth/login", {
          method: "POST",
          skipAuthRedirect: true,
          body: JSON.stringify({ identifier: cleanId, password }),
        });

        const token = res.data?.token;
        const user = mapUser(res.data.user);
        setStoredToken(token);
        setCurrentUser(user);
        await loadRoleData(user.role);
        return { ok: true, data: user };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Login gagal.") };
      }
    },
    [loadRoleData]
  );

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiFetch("/auth/logout", { method: "POST", skipAuthRedirect: true });
      }
    } catch {
      // Ignore logout API errors
    } finally {
      setStoredToken(null);
      clearSessionState();
    }
  }, [clearSessionState]);

  // Products & Categories
  const saveProduct = useCallback(
    async (input: Omit<Product, "id"> & { id?: string }): Promise<ActionResult<Product>> => {
      try {
        const payload = {
          sku: input.sku.trim(),
          barcode: input.barcode.trim() || null,
          name: input.name.trim(),
          categoryId: Number(input.categoryId),
          unitId: Number(input.unitId),
          costPrice: Number(input.costPrice),
          sellingPrice: Number(input.sellingPrice),
          stock: Number(input.stock),
          minimumStock: Number(input.minimumStock),
          isActive: input.isActive,
          confirmNegativeMargin: input.sellingPrice < input.costPrice,
        };

        const res = input.id
          ? await apiFetch<{ data: Record<string, unknown> }>(`/products/${input.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            })
          : await apiFetch<{ data: Record<string, unknown> }>("/products", {
              method: "POST",
              body: JSON.stringify(payload),
            });

        const saved = mapProduct(res.data);
        setProducts((prev) =>
          input.id
            ? prev.map((p) => (p.id === saved.id ? saved : p))
            : [saved, ...prev]
        );
        return { ok: true, data: saved };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyimpan produk.") };
      }
    },
    []
  );

  const toggleProductStatus = useCallback(
    async (productId: string): Promise<ActionResult> => {
      const target = products.find((p) => p.id === productId);
      if (!target) return { ok: false, error: "Produk tidak ditemukan." };
      try {
        await apiFetch<{ data: Record<string, unknown> }>(
          `/products/${productId}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ isActive: !target.isActive }),
          }
        );
        setProducts((prev) =>
          prev.map((p) => (p.id === productId ? { ...p, isActive: !p.isActive } : p))
        );
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal mengubah status produk.") };
      }
    },
    [products]
  );

  const saveCategory = useCallback(
    async (
      input: Omit<Category, "id"> & { id?: string }
    ): Promise<ActionResult<Category>> => {
      try {
        const payload = {
          name: input.name.trim(),
          description: input.description.trim(),
          isActive: input.isActive,
        };
        const res = input.id
          ? await apiFetch<{ data: Record<string, unknown> }>(`/categories/${input.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            })
          : await apiFetch<{ data: Record<string, unknown> }>("/categories", {
              method: "POST",
              body: JSON.stringify(payload),
            });
        const saved = mapCategory(res.data);
        setCategories((prev) =>
          input.id
            ? prev.map((c) => (c.id === saved.id ? saved : c))
            : [...prev, saved]
        );
        return { ok: true, data: saved };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyimpan kategori.") };
      }
    },
    []
  );

  const toggleCategoryStatus = useCallback(
    async (categoryId: string): Promise<ActionResult> => {
      const target = categories.find((c) => c.id === categoryId);
      if (!target) return { ok: false, error: "Kategori tidak ditemukan." };
      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>(
          `/categories/${categoryId}`,
          {
            method: "PATCH",
            body: JSON.stringify({ isActive: !target.isActive }),
          }
        );
        const saved = mapCategory(res.data);
        setCategories((prev) => prev.map((c) => (c.id === categoryId ? saved : c)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal mengubah status kategori.") };
      }
    },
    [categories]
  );

  // POS & Sales
  const completeSale = useCallback(
    async (input: CreateSaleInput): Promise<ActionResult<Sale>> => {
      try {
        const payload = {
          items: input.items.map((item) => ({
            productId: Number(item.productId),
            quantity: item.qty,
            discount: item.discount,
          })),
          discount: input.transactionDiscount,
          payment: {
            method: input.paymentMethod,
            amount: input.paidAmount,
            referenceNumber: input.paymentReference || null,
          },
        };
        const res = await apiFetch<{ data: Record<string, unknown> }>("/sales", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const sale = mapSale(res.data);
        setSales((prev) => [sale, ...prev]);

        // Refresh products & movements so stock stays accurate
        if (currentUser?.role === "kasir") {
          const prodRes = await apiFetch<{ data: Record<string, unknown>[] }>(
            "/pos/products"
          );
          setProducts((prodRes.data ?? []).map(mapProduct));
        } else {
          await refreshData();
        }
        return { ok: true, data: sale };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal memproses transaksi.") };
      }
    },
    [currentUser?.role, refreshData]
  );

  const fetchSaleDetail = useCallback(async (saleId: string): Promise<Sale | null> => {
    try {
      const res = await apiFetch<{ data: Record<string, unknown> }>(`/sales/${saleId}`);
      const detail = mapSale(res.data);
      setSales((prev) => prev.map((s) => (s.id === detail.id ? detail : s)));
      return detail;
    } catch {
      return null;
    }
  }, []);

  const refundSale = useCallback(
    async (
      saleId: string,
      reason: string,
      restock: boolean
    ): Promise<ActionResult<Sale>> => {
      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>(
          `/sales/${saleId}/refunds`,
          {
            method: "POST",
            body: JSON.stringify({ reason: reason.trim(), restock }),
          }
        );
        const updated = mapSale(res.data);
        setSales((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        await refreshData();
        return { ok: true, data: updated };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal memproses refund.") };
      }
    },
    [refreshData]
  );

  const reprintReceipt = useCallback(async (saleId: string): Promise<ActionResult> => {
    try {
      await apiFetch(`/sales/${saleId}/receipt/reprint`, { method: "POST" });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: getErrorMessage(err, "Gagal mencatat cetak ulang.") };
    }
  }, []);

  // Inventory
  const adjustStock = useCallback(
    async (
      productId: string,
      qtyChange: number,
      reason: StockAdjustmentReason,
      notes?: string
    ): Promise<ActionResult> => {
      try {
        const draftRes = await apiFetch<{ data: { id: number } }>(
          "/inventory/adjustments",
          {
            method: "POST",
            body: JSON.stringify({
              reason,
              notes: notes?.trim() || undefined,
              items: [{ productId: Number(productId), qtyChange }],
            }),
          }
        );
        await apiFetch(`/inventory/adjustments/${draftRes.data.id}/confirm`, {
          method: "POST",
        });
        await refreshData();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyesuaikan stok.") };
      }
    },
    [refreshData]
  );

  // Suppliers & Purchases
  const saveSupplier = useCallback(
    async (
      input: Omit<Supplier, "id"> & { id?: string }
    ): Promise<ActionResult<Supplier>> => {
      try {
        const payload = {
          name: input.name.trim(),
          contactName: input.contactName.trim(),
          phone: input.phone.trim(),
          email: input.email.trim() || null,
          address: input.address.trim(),
          notes: input.notes.trim() || null,
          isActive: input.isActive,
        };
        const res = input.id
          ? await apiFetch<{ data: Record<string, unknown> }>(`/suppliers/${input.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            })
          : await apiFetch<{ data: Record<string, unknown> }>("/suppliers", {
              method: "POST",
              body: JSON.stringify(payload),
            });
        const saved = mapSupplier(res.data);
        setSuppliers((prev) =>
          input.id
            ? prev.map((s) => (s.id === saved.id ? saved : s))
            : [...prev, saved]
        );
        return { ok: true, data: saved };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyimpan supplier.") };
      }
    },
    []
  );

  const createPurchase = useCallback(
    async (input: {
      supplierId: string;
      notes: string;
      discount: number;
      items: Array<{ productId: string; qtyOrdered: number; unitCost: number }>;
    }): Promise<ActionResult<Purchase>> => {
      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>("/purchases", {
          method: "POST",
          body: JSON.stringify({
            supplierId: Number(input.supplierId),
            discount: input.discount,
            notes: input.notes.trim() || undefined,
            items: input.items.map((i) => ({
              productId: Number(i.productId),
              qtyOrdered: i.qtyOrdered,
              unitCost: i.unitCost,
            })),
          }),
        });
        const created = mapPurchase(res.data);
        setPurchases((prev) => [created, ...prev]);
        return { ok: true, data: created };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal membuat pembelian.") };
      }
    },
    []
  );

  const fetchPurchaseDetail = useCallback(
    async (purchaseId: string): Promise<Purchase | null> => {
      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>(
          `/purchases/${purchaseId}`
        );
        const detail = mapPurchase(res.data);
        setPurchases((prev) => prev.map((p) => (p.id === detail.id ? detail : p)));
        return detail;
      } catch {
        return null;
      }
    },
    []
  );

  const receivePurchase = useCallback(
    async (
      purchaseId: string,
      receivedMap: Record<string, number>
    ): Promise<ActionResult<Purchase>> => {
      try {
        const items = Object.entries(receivedMap)
          .filter(([, qty]) => qty > 0)
          .map(([productId, qtyReceived]) => ({
            productId: Number(productId),
            qtyReceived,
          }));

        if (items.length === 0) {
          return { ok: false, error: "Masukkan minimal 1 kuantitas barang yang diterima." };
        }

        const res = await apiFetch<{ data: Record<string, unknown> }>(
          `/purchases/${purchaseId}/receive`,
          {
            method: "POST",
            body: JSON.stringify({ items }),
          }
        );
        const updated = mapPurchase(res.data);
        setPurchases((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        await refreshData();
        return { ok: true, data: updated };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal memproses penerimaan.") };
      }
    },
    [refreshData]
  );

  // Users & Settings
  const saveUser = useCallback(
    async (
      input: Omit<User, "id" | "lastLoginAt"> & { id?: string; password?: string }
    ): Promise<ActionResult<User>> => {
      try {
        const payload = input.id
          ? {
              name: input.name.trim(),
              username: input.username.trim(),
              email: input.email.trim(),
              role: input.role,
              isActive: input.isActive,
              ...(input.password ? { password: input.password } : {}),
            }
          : {
              name: input.name.trim(),
              username: input.username.trim(),
              email: input.email.trim(),
              password: input.password || "password123",
              role: input.role,
              isActive: input.isActive,
            };

        const res = input.id
          ? await apiFetch<{ data: Record<string, unknown> }>(`/users/${input.id}`, {
              method: "PATCH",
              body: JSON.stringify(payload),
            })
          : await apiFetch<{ data: Record<string, unknown> }>("/users", {
              method: "POST",
              body: JSON.stringify(payload),
            });

        const saved = mapUser(res.data);
        setUsers((prev) =>
          input.id
            ? prev.map((u) => (u.id === saved.id ? saved : u))
            : [...prev, saved]
        );
        return { ok: true, data: saved };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyimpan pengguna.") };
      }
    },
    []
  );

  const toggleUserStatus = useCallback(
    async (userId: string): Promise<ActionResult> => {
      const target = users.find((u) => u.id === userId);
      if (!target) return { ok: false, error: "Pengguna tidak ditemukan." };
      try {
        const res = await apiFetch<{ data: Record<string, unknown> }>(`/users/${userId}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: !target.isActive }),
        });
        const updated = mapUser(res.data);
        setUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal mengubah status pengguna.") };
      }
    },
    [users]
  );

  const updateSettings = useCallback(
    async (next: StoreSettings): Promise<ActionResult> => {
      try {
        const res = await apiFetch<{ data: StoreSettings }>("/settings", {
          method: "PATCH",
          body: JSON.stringify(next),
        });
        if (res.data) {
          setSettings(res.data);
        } else {
          setSettings(next);
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: getErrorMessage(err, "Gagal menyimpan pengaturan.") };
      }
    },
    []
  );

  const contextValue = useMemo<PosContextValue>(
    () => ({
      isHydrated,
      isLoadingData,
      currentUser,
      users,
      categories,
      units,
      products,
      suppliers,
      purchases,
      sales,
      stockMovements,
      settings,
      toasts,
      theme,
      toggleTheme,
      pushToast,
      dismissToast,
      loginWithCredentials,
      logout,
      refreshData,
      saveProduct,
      toggleProductStatus,
      saveCategory,
      toggleCategoryStatus,
      completeSale,
      refundSale,
      fetchSaleDetail,
      reprintReceipt,
      adjustStock,
      saveSupplier,
      createPurchase,
      receivePurchase,
      fetchPurchaseDetail,
      saveUser,
      toggleUserStatus,
      updateSettings,
    }),
    [
      isHydrated,
      isLoadingData,
      currentUser,
      users,
      categories,
      units,
      products,
      suppliers,
      purchases,
      sales,
      stockMovements,
      settings,
      toasts,
      theme,
      toggleTheme,
      pushToast,
      dismissToast,
      loginWithCredentials,
      logout,
      refreshData,
      saveProduct,
      toggleProductStatus,
      saveCategory,
      toggleCategoryStatus,
      completeSale,
      refundSale,
      fetchSaleDetail,
      reprintReceipt,
      adjustStock,
      saveSupplier,
      createPurchase,
      receivePurchase,
      fetchPurchaseDetail,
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
