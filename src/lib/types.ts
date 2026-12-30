export type Lang = "ar" | "en";

export type SizeId = "small" | "medium";

export interface ProductItem {
  id: string;
  slug: string;
  category: "classic" | "sauce" | "bar";
  nameEn: string;
  nameAr: string;
  toppingEn: string;
  toppingAr: string;
  toppingPrice: number;
  smallPrice: number;
  mediumPrice: number;
  descriptionEn: string;
  descriptionAr: string;
  badgeEn?: string;
  badgeAr?: string;
  image: string;
  underToppingLayerImage?: string;
  toppingLayerImage?: string;
  layerAccent?: string;
  defaultView?: "layers" | "photo";
  isActive?: boolean;
  isOutOfStock?: boolean;
  sortOrder?: number;
}

export interface ExtraAddon {
  id: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  price: number;
  category: "sauce" | "bar" | "special";
  isActive?: boolean;
  isOutOfStock?: boolean;
  sortOrder?: number;
}

export interface FamilyTrayOption {
  id: string;
  nameEn: string;
  nameAr: string;
  servesEn: string;
  servesAr: string;
  price: number;
  descriptionEn: string;
  descriptionAr: string;
}

export interface FamilyBaseTopping {
  id: string;
  nameEn: string;
  nameAr: string;
  price: number;
}

export interface PurchaseLog {
  id: string;
  timestamp: string;
  type: "purchase" | "free_redeem" | "birthday_discount";
  itemSummary: string;
  note?: string;
  stampsAfter: number;
  freeRewardsAfter: number;
}

export interface Customer {
  id: string;
  memberCode: string;
  name: string;
  phone: string;
  email?: string;
  birthDate: string; // YYYY-MM-DD
  stamps: number; // 0..8 (at 9 => +1 freeRewardsAvailable, resets to 0)
  totalPurchases: number;
  freeRewardsAvailable: number;
  freeRewardsRedeemed: number;
  birthdayDiscountRedeemedYear: number | null;
  purchases: PurchaseLog[];
  createdAt: string;
}

export interface CustomerView extends Customer {
  isBirthdayToday: boolean;
  birthdayDiscountEligible: boolean;
  daysUntilBirthday: number;
  stampsForFree: number;
  birthdayDiscountPercent: number;
}

export interface ReservationItem {
  productId: string;
  nameEn: string;
  nameAr: string;
  size: string;
  unitPrice: number;
  quantity: number;
  extras?: {
    id: string;
    nameEn: string;
    nameAr: string;
    price: number;
    quantity: number;
  }[];
}

export interface Reservation {
  id: string;
  reservationCode: string;
  type: "standard" | "family";
  customerId: string | null;
  memberCode: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupDate: string; // YYYY-MM-DD
  pickupTime: string;
  items: ReservationItem[];
  extras: {
    id: string;
    nameEn: string;
    nameAr: string;
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  birthdayDiscountApplied: boolean;
  discountAmount: number;
  totalPrice: number;
  notes: string;
  status: "pending" | "confirmed" | "ready" | "completed" | "cancelled";
  createdAt: string;
}

export interface AdminUser {
  id: string;
  phone: string;
  name: string;
  role: "owner" | "manager" | "cashier";
  passcodeHash?: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  adminPhone: string;
  adminName: string;
  action: string;
  details: string;
  ip?: string;
}

export interface AdminSessionRecord {
  tokenHash: string;
  adminId: string;
  phone: string;
  name: string;
  expiresAt: string;
  createdAt: string;
}

export interface StaticPhotoAsset {
  url: string;
  filename: string;
  folder: "products" | "layers";
  sizeBytes: number;
  modifiedAt: string;
}

export interface StoreSettings {
  staffPin: string;
  stampsForFree: number;
  birthdayDiscountPercent: number;
}

export interface DatabaseSchema {
  products: ProductItem[];
  extraToppings: ExtraAddon[];
  customers: Customer[];
  reservations: Reservation[];
  adminUsers: AdminUser[];
  adminSessions: AdminSessionRecord[];
  auditLogs?: AdminAuditLog[];
  settings: StoreSettings;
}
