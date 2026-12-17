import { Role } from "@/types/pos";

export type NavKey =
  | "dashboard"
  | "pos"
  | "transaksi"
  | "produk"
  | "kategori"
  | "stok"
  | "pembelian"
  | "supplier"
  | "laporan"
  | "pengguna"
  | "pengaturan";

export interface NavItem {
  key: NavKey;
  label: string;
  href: string;
  roles: Role[];
}

export const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    href: "/dashboard",
    roles: ["owner", "admin", "kasir", "staff"],
  },
  {
    key: "pos",
    label: "POS / Kasir",
    href: "/pos",
    roles: ["owner", "admin", "kasir"],
  },
  {
    key: "transaksi",
    label: "Transaksi",
    href: "/transaksi",
    roles: ["owner", "admin", "kasir"],
  },
  {
    key: "produk",
    label: "Produk",
    href: "/produk",
    roles: ["owner", "admin", "staff"],
  },
  {
    key: "kategori",
    label: "Kategori",
    href: "/kategori",
    roles: ["owner", "admin"],
  },
  {
    key: "stok",
    label: "Stok & Kartu Stok",
    href: "/stok",
    roles: ["owner", "admin", "staff"],
  },
  {
    key: "pembelian",
    label: "Pembelian",
    href: "/pembelian",
    roles: ["owner", "admin", "staff"],
  },
  {
    key: "supplier",
    label: "Supplier",
    href: "/supplier",
    roles: ["owner", "admin"],
  },
  {
    key: "laporan",
    label: "Laporan",
    href: "/laporan",
    roles: ["owner", "admin"],
  },
  {
    key: "pengguna",
    label: "Pengguna",
    href: "/pengguna",
    roles: ["owner"],
  },
  {
    key: "pengaturan",
    label: "Pengaturan",
    href: "/pengaturan",
    roles: ["owner"],
  },
];

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  kasir: "Kasir",
  staff: "Staff Gudang",
};

export function canAccessNav(role: Role, key: NavKey): boolean {
  const item = NAV_ITEMS.find((n) => n.key === key);
  return item ? item.roles.includes(role) : false;
}

export const PERMISSIONS = {
  canManageProducts: (role: Role) => role === "owner" || role === "admin",
  canManageCategories: (role: Role) => role === "owner" || role === "admin",
  canManageSuppliers: (role: Role) => role === "owner" || role === "admin",
  canCreatePurchase: (role: Role) => role === "owner" || role === "admin",
  canReceivePurchase: (role: Role) => role === "owner" || role === "admin" || role === "staff",
  canAdjustStock: (role: Role) => role === "owner" || role === "admin" || role === "staff",
  canRefundSale: (role: Role) => role === "owner" || role === "admin",
  canReprintReceipt: (role: Role) => role === "owner" || role === "admin" || role === "kasir",
  canViewAllSales: (role: Role) => role === "owner" || role === "admin",
  canManageUsers: (role: Role) => role === "owner",
  canManageSettings: (role: Role) => role === "owner",
};
