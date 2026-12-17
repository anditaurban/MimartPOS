export type Role = "owner" | "admin" | "kasir" | "staff";

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  isActive: boolean;
}

export interface Unit {
  id: string;
  name: string;
  abbreviation: string;
}

export interface Product {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  categoryId: string;
  unitId: string;
  costPrice: number;
  sellingPrice: number;
  stock: number;
  minimumStock: number;
  isActive: boolean;
  hasTransactions?: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  email: string;
  address: string;
  notes: string;
  isActive: boolean;
}

export type PurchaseStatus = "draft" | "partial" | "completed" | "cancelled";

export interface PurchaseItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  qtyOrdered: number;
  qtyReceived: number;
  unitCost: number;
  lineTotal: number;
}

export interface Purchase {
  id: string;
  purchaseNumber: string;
  supplierId: string;
  supplierName: string;
  status: PurchaseStatus;
  subtotal: number;
  discount: number;
  total: number;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  items: PurchaseItem[];
}

export type PaymentMethod = "cash" | "qris" | "debit" | "transfer";
export type SaleStatus = "completed" | "refunded";

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  qty: number;
  unitPrice: number;
  costPrice: number;
  discount: number;
  lineTotal: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  cashierId: string;
  cashierName: string;
  subtotal: number;
  itemDiscountTotal: number;
  transactionDiscount: number;
  total: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  status: SaleStatus;
  refundReason?: string;
  refundedAt?: string;
  refundedBy?: string;
  soldAt: string;
  items: SaleItem[];
}

export type StockMovementType =
  | "sale"
  | "purchase_receive"
  | "adjustment_in"
  | "adjustment_out"
  | "refund_in";

export type StockAdjustmentReason =
  | "rusak"
  | "hilang"
  | "koreksi"
  | "kedaluwarsa"
  | "lainnya";

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  movementType: StockMovementType;
  qtyChange: number;
  stockBefore: number;
  stockAfter: number;
  referenceNumber: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  receiptFooter: string;
  maxDiscountPercentKasir: number;
  maxDiscountPercentAdmin: number;
  allowNegativeMarginWithWarning: boolean;
  enabledPaymentMethods: PaymentMethod[];
}
