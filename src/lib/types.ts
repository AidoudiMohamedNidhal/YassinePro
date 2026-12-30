export type Lang = "fr" | "ar";

export type UserRole =
  | "super_admin"
  | "admin"
  | "confirmateur"
  | "stock_manager"
  | "finance"
  | "partner";

export type PartnerStatus = "pending" | "approved" | "suspended" | "rejected";

export type CommissionType = "fixed" | "percent";

export type OrderStatus =
  | "nouvelle_commande"
  | "a_confirmer"
  | "confirmee"
  | "transmise_fournisseur"
  | "en_livraison"
  | "livree"
  | "paiement_recu"
  | "annulee"
  | "retournee"
  | "pas_de_reponse";

export type LedgerEntryType = "pending" | "eligible" | "voided" | "payout";

export type OfferType = "buy_x_price" | "bundle_pack" | "promo_code" | "flash_sale";

export interface UserAccount {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface Partner {
  id: string;
  userId: string;
  slug: string;
  storeName: string;
  bioFr: string;
  bioAr: string;
  phone: string;
  city: string;
  payoutMethod: "D17" | "Virement bancaire" | "Espèces";
  payoutAccount: string;
  status: PartnerStatus;
  themeConfig: {
    accentColor?: string;
    bannerTextFr?: string;
    bannerTextAr?: string;
  };
  approvedAt?: string;
  createdAt: string;
}

export interface Governorate {
  code: string;
  nameFr: string;
  nameAr: string;
  deliveryFeeMillimes: number;
  estimatedDays: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  phone: string;
  city: string;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  slug: string;
  nameFr: string;
  nameAr: string;
  sortOrder: number;
  isActive: boolean;
}

export interface AdCreative {
  id: string;
  type: "image" | "video";
  titleFr: string;
  titleAr: string;
  url: string;
  captionFr: string;
  captionAr: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  categoryId: string;
  supplierId: string;
  nameFr: string;
  nameAr: string;
  descriptionFr: string;
  descriptionAr: string;
  costPriceMillimes: number; // Strictly Admin/Finance only
  salePriceMillimes: number;
  compareAtPriceMillimes?: number;
  commissionType: CommissionType;
  commissionValue: number; // millimes if fixed, integer percent (e.g. 15) if percent
  stockAvailable: number;
  stockReserved: number;
  images: string[];
  adCreatives: AdCreative[];
  isFeatured: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface Offer {
  id: string;
  type: OfferType;
  titleFr: string;
  titleAr: string;
  descriptionFr: string;
  descriptionAr: string;
  productId?: string;
  minQuantity: number;
  bundlePriceMillimes?: number;
  discountPercent?: number;
  promoCode?: string;
  partnerCommissionOverrideMillimes?: number;
  endsAt?: string;
  isActive: boolean;
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  productSlug: string;
  productNameFr: string;
  productNameAr: string;
  quantity: number;
  unitPriceMillimes: number;
  unitCostMillimes: number;
  unitCommissionMillimes: number;
  lineTotalMillimes: number;
}

export interface OrderStatusEvent {
  fromStatus?: OrderStatus;
  toStatus: OrderStatus;
  changedByName: string;
  note?: string;
  createdAt: string;
}

export interface RiskFlag {
  code: "DUPLICATE_RECENT_PHONE" | "PREVIOUS_RETURNED_OR_CANCELLED" | "HIGH_VALUE_COD";
  severity: "warning" | "danger";
  messageFr: string;
  messageAr: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  partnerId?: string;
  partnerSlug?: string;
  partnerStoreName?: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  customerPhoneNormalized: string;
  governorateCode: string;
  city: string;
  address: string;
  customerNote?: string;
  promoCodeUsed?: string;
  appliedOfferTitle?: string;
  items: OrderItem[];
  subtotalMillimes: number;
  deliveryFeeMillimes: number;
  discountMillimes: number;
  totalMillimes: number;
  partnerCommissionMillimes: number;
  costTotalMillimes: number;
  netProfitMillimes: number;
  riskFlags: RiskFlag[];
  cancellationReason?: string;
  internalNotes?: string;
  history: OrderStatusEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface CommissionLedgerEntry {
  id: string;
  partnerId: string;
  orderId?: string;
  orderNumber?: string;
  type: LedgerEntryType;
  amountMillimes: number;
  note: string;
  createdByName: string;
  createdAt: string;
}

export interface Payout {
  id: string;
  partnerId: string;
  amountMillimes: number;
  method: "D17" | "Virement bancaire" | "Espèces";
  reference: string;
  note?: string;
  paidByName: string;
  paidAt: string;
}

export interface Expense {
  id: string;
  category: "ads" | "delivery_loss" | "packaging" | "software" | "salaries" | "other";
  label: string;
  amountMillimes: number;
  incurredOn: string;
  createdAt: string;
}

export interface KuzanDatabase {
  users: UserAccount[];
  partners: Partner[];
  suppliers: Supplier[];
  categories: Category[];
  products: Product[];
  offers: Offer[];
  orders: Order[];
  ledger: CommissionLedgerEntry[];
  payouts: Payout[];
  expenses: Expense[];
}

export interface SessionUser {
  userId: string;
  email: string;
  fullName: string;
  role: UserRole;
  partnerId?: string;
  partnerSlug?: string;
}

// Public safe product (never exposes costPriceMillimes or supplierId)
export type PublicProduct = Omit<Product, "costPriceMillimes" | "supplierId" | "commissionType" | "commissionValue" | "adCreatives"> & {
  categoryNameFr: string;
  categoryNameAr: string;
};

// Partner safe product (includes commission & ad creatives, NEVER costPrice or supplierId)
export type PartnerProduct = Omit<Product, "costPriceMillimes" | "supplierId"> & {
  categoryNameFr: string;
  categoryNameAr: string;
  calculatedUnitCommissionMillimes: number;
};

// Partner safe order (customer phone masked, NEVER exposes costTotal or netProfit)
export interface PartnerOrderView {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  customerFirstName: string;
  customerPhoneMasked: string;
  governorateCode: string;
  city: string;
  itemsSummary: string;
  totalMillimes: number;
  partnerCommissionMillimes: number;
  commissionState: "pending" | "eligible" | "voided";
  cancellationReason?: string;
  createdAt: string;
}
