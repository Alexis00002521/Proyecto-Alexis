// -------------------------------------------------------------------------
// MODELOS: forma de los datos que devuelve la API y del estado local
// -------------------------------------------------------------------------
export type UserRole = 'admin' | 'seller';
export type UserStatus = 'active' | 'suspended';
export type SaleMode = 'unit' | 'dollar_offer' | 'weight_lb';
export type ToastType = 'success' | 'warning' | 'error';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface UserInput {
  name: string;
  role: UserRole;
  status: UserStatus;
}

export interface DeletedUser {
  id: string;
  name: string;
  role: UserRole;
  deletedAt: string;
  remainingDays: number;
}

export interface SaleModes {
  unit: boolean;
  dollarOfferQty: number | null;
  pricePerLb: number | null;
  stockPerLb: number;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  category: string;
  image: string;
  saleModes: SaleModes;
}

export interface ProductInput {
  name: string;
  price: number;
  stock: number;
  category: string;
  image: string;
  saleModes: SaleModes;
}

export interface SaleItem {
  productId: string;
  name: string;
  mode: SaleMode;
  modeLabel: string;
  qty: number;
  stockDeduction: number;
  price: number;
}

export interface Sale {
  id: string;
  sellerId: string;
  sellerName: string;
  items: SaleItem[];
  total: number;
  cashReceived: number;
  change: number;
  date: string;
  time: string;
}

export interface Restock {
  id: string;
  productId: string;
  productName: string;
  supplier: string;
  quantity: number;
  cost: number;
  userId: string;
  userName: string;
  date: string;
  time: string;
}

export interface RestockResult {
  restock: Restock;
  product: Product;
}

export interface SellerTotal {
  id: string;
  name: string;
  amount: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  stockQty: number;
  revenue: number;
}

export interface Dashboard {
  totalRevenue: number;
  totalTransactions: number;
  topSeller: SellerTotal | null;
  sellerTotals: SellerTotal[];
  topProduct: TopProduct | null;
  topProducts: TopProduct[];
  lowStockThreshold: number;
  lowStockCount: number;
  recentSales: Sale[];
}

// Línea del ticket en la caja (antes de confirmar la venta)
export interface CartLine {
  lineId: string;
  productId: string;
  name: string;
  mode: SaleMode;
  modeLabel: string;
  qty: number;
  stockDeduction: number;
  stockPerUnit: number;
  price: number;
}

export interface AppState {
  currentUserId: string | null;
  users: User[];
  deletedUsers: DeletedUser[];
  products: Product[];
  sales: Sale[];
  restocks: Restock[];
  dashboard: Dashboard | null;
  cart: CartLine[];
}
