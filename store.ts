export type ProductCategory =
  | 'Electronics'
  | 'Fashion'
  | 'Beauty & Personal Care'
  | 'Home & Living'
  | 'Sports & Outdoors'
  | 'Toys & Games'
  | 'Health & Wellness'
  | 'Grocery & Essentials';

export type CategoryFilter = 'All' | ProductCategory;

export type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating-desc' | 'discount-desc';

export type Currency = 'PKR' | 'USD';

export type VectorProductType =
  | 'earbuds'
  | 'smartwatch'
  | 'sneakers'
  | 'perfume'
  | 'headphones'
  | 'airfryer'
  | 'jacket'
  | 'skincare'
  | 'kettlebell'
  | 'toybear'
  | 'supplements'
  | 'organicbasket';

export interface ProductVariant {
  id: string;
  name: string;
  swatchHex: string;
  priceDeltaPkr?: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  subtitle: string;
  brand: string;
  category: ProductCategory;
  pricePkr: number;
  originalPricePkr?: number;
  discountPercent?: number;
  rating: number;
  reviewLabel: string;
  image?: string;
  galleryImages?: string[];
  videoUrl?: string;
  vectorType?: VectorProductType;
  alt: string;
  availability: 'In Stock' | 'Limited Edition' | 'Out of Stock';
  stockCount?: number;
  leadTime: string;
  specs: string;
  origin: string;
  description: string;
  isBestDeal?: boolean;
  isCustomizable?: boolean;
  variants: ProductVariant[];
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  variantPurchased: string;
  verifiedPurchase: boolean;
  title: string;
  comment: string;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
  isCustomized?: boolean;
  customNote?: string;
}

export type PaymentMethod = 'card' | 'cod' | 'advance';

export type AdvanceChannel = 'Bank Transfer' | 'JazzCash' | 'Easypaisa';

export type AdvanceMode = 'full' | 'deposit25' | 'deposit30';

export interface OrderCustomer {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  items: Array<{
    productId: string;
    name: string;
    variantName: string;
    unitPricePkr: number;
    quantity: number;
    isCustomized?: boolean;
    customNote?: string;
  }>;
  subtotalPkr: number;
  discountPkr: number;
  shippingPkr: number;
  codTaxPkr?: number;
  resellerTaxPkr?: number;
  totalPkr: number;
  currencyAtOrder: Currency;
  paymentMethod: PaymentMethod;
  advanceDetails?: {
    channel: AdvanceChannel;
    mode: AdvanceMode;
    referenceId: string;
    advanceAmountPkr: number;
    balanceOnDeliveryPkr: number;
  };
  customer: OrderCustomer;
  status: string;
  trackingNumber?: string;
  courierName?: string;
  estimatedDelivery?: string;
  trackingStage?: number;
  tags?: string[];
  resellerDetails?: {
    businessName: string;
    customerPricePkr: number;
    wholesaleCostPkr: number;
    profitEarnedPkr: number;
    whiteLabelDispatch: boolean;
  };
}

export interface ResellerProfile {
  enabled: boolean;
  businessName: string;
  phone: string;
  payoutAccount: string;
  joiningFeePaid?: boolean;
  joiningFeeAmountPkr?: number;
  joiningPaymentChannel?: AdvanceChannel | 'Card';
  joiningPaymentRef?: string;
  joinedAt?: string;
}

export interface DashboardPictures {
  heroLuxury: string;
  heroAudio: string;
  heroLiving: string;
  bannerFashion: string;
  manageStudio: string;
}

export interface StorePaymentAccount {
  id: string;
  channel: AdvanceChannel;
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  isDefault?: boolean;
}

export type DeliveryChargeType = 'per_order' | 'threshold';

export interface DeliveryChargeConfig {
  feePerOrderPkr: number;
  chargeType: DeliveryChargeType;
  freeAbovePkr: number;
  codTaxPkr?: number;
  resellerTaxPkr?: number;
}

export type AdPlacement = 'top_banner' | 'hero_spotlight' | 'catalog_strip';

export type AdTheme = 'obsidian' | 'gold' | 'emerald';

export interface StoreAd {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
  placement: AdPlacement;
  targetCategory?: CategoryFilter;
  targetProductId?: string;
  promoCode?: string;
  imageUrl?: string;
  bgTheme?: AdTheme;
  active: boolean;
  clicks?: number;
}

