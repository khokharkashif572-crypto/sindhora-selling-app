import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  Apple,
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Flame,
  Gamepad2,
  Gift,
  Grid,
  Headphones,
  Heart,
  HeartPulse,
  Home,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Monitor,
  PackageCheck,
  Phone,
  RotateCcw,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Tag,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  auth,
  ensureUserProfile,
  fetchDeliveryChargeConfig,
  fetchStoreAds,
  fetchStorePaymentAccounts,
  fetchUserOrdersFromServer,
  linkEmailPasswordToCurrentUser,
  refreshAuthUser,
  resendVerificationEmail,
  saveDeliveryChargeConfigToCloud,
  saveOrderToCloud,
  saveStoreAdsToCloud,
  saveStorePaymentAccountsToCloud,
  sendPasswordReset,
  signInWithEmailPassword,
  signInWithGoogle,
  signOutAccount,
  signUpWithEmailPassword,
  subscribeUserOrders,
  updateCloudUserPreferences,
  updateOrderInCloud,
} from './firebase';
import { CartDrawer, DrawerTab } from './components/CartDrawer';
import { CompareModal, CompareTray } from './components/CompareModal';
import { FaqAccordion } from './components/FaqAccordion';
import { Header } from './components/Header';
import { LoginModal } from './components/LoginModal';
import { ManageApp } from './components/ManageApp';
import {
  MobileAppModal,
  OfflineIndicator,
  PWAInstallBanner,
  ServiceWorkerUpdateToast,
} from './components/MobileAppModal';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import {
  getCategoryVectorType,
  ProductVectorVisual,
  SindhoraCrestLogo,
} from './components/SindhoraArtwork';
import {
  CATEGORY_LIST,
  DEFAULT_DASHBOARD_PICTURES,
  DEFAULT_DELIVERY_CONFIG,
  DEFAULT_PAYMENT_ACCOUNTS,
  DEFAULT_STORE_ADS,
  formatCurrency,
  getProductStockCount,
  getWhatsAppUrl,
  HELPLINE_DISPLAY_PHONE,
  HELPLINE_HOURS,
  isProductOutOfStock,
  PRODUCTS,
  sanitizeDeliveryChargeConfig,
  sanitizeStoreAds,
} from './data/products';
import {
  CartItem,
  CategoryFilter,
  Currency,
  DashboardPictures,
  DeliveryChargeConfig,
  OrderRecord,
  Product,
  ProductCategory,
  ResellerProfile,
  SortOption,
  StoreAd,
  StorePaymentAccount,
} from './types/store';

const STORAGE_KEYS = {
  cart: 'sindhora_cart_v1',
  saved: 'sindhora_saved_v1',
  orders: 'sindhora_orders_v1',
  currency: 'sindhora_currency_v1',
  reseller: 'sindhora_reseller_v1',
  compare: 'sindhora_compare_v1',
  products: 'sindhora_products_v1',
  activeApp: 'sindhora_active_app_v1',
  dashboardPictures: 'sindhora_dashboard_pictures_v1',
  paymentAccounts: 'sindhora_payment_accounts_v1',
  deliveryConfig: 'sindhora_delivery_config_v1',
  ads: 'sindhora_ads_v1',
};

type ActiveAppMode = 'selling' | 'manage';

function getInitialAppMode(): ActiveAppMode {
  try {
    const param = new URLSearchParams(window.location.search).get('app');
    if (param === 'manage' || param === 'selling') return param;
    const saved = readStorage<string>(STORAGE_KEYS.activeApp, 'selling');
    return saved === 'manage' ? 'manage' : 'selling';
  } catch {
    return 'selling';
  }
}

const DEFAULT_RESELLER: ResellerProfile = {
  enabled: false,
  businessName: '',
  phone: '',
  payoutAccount: '',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function getCategoryIcon(category: ProductCategory) {
  switch (category) {
    case 'Electronics':
      return <Monitor className="w-4 h-4 text-[#2563EB]" />;
    case 'Fashion':
      return <Shirt className="w-4 h-4 text-[#D97706]" />;
    case 'Beauty & Personal Care':
      return <Sparkles className="w-4 h-4 text-[#DB2777]" />;
    case 'Home & Living':
      return <Home className="w-4 h-4 text-[#0D9488]" />;
    case 'Sports & Outdoors':
      return <Dumbbell className="w-4 h-4 text-[#475569]" />;
    case 'Toys & Games':
      return <Gamepad2 className="w-4 h-4 text-[#EA580C]" />;
    case 'Health & Wellness':
      return <HeartPulse className="w-4 h-4 text-[#16A34A]" />;
    case 'Grocery & Essentials':
      return <ShoppingBag className="w-4 h-4 text-[#65A30D]" />;
  }
}

const HERO_SLIDES = [
  {
    id: 'luxury-edition',
    titleLine1: 'Your One-Stop Online',
    titleLine2: 'Shopping Destination',
    subtitle: 'Where shopping meets convenience, quality, and style — fashion, beauty, electronics, perfumes & home.',
    ctaLabel: 'Shop Now',
    targetCategory: 'All' as CategoryFilter,
  },
  {
    id: 'electronics-drop',
    titleLine1: 'Signature Audio',
    titleLine2: '& Smart Wearables',
    subtitle: 'Up to 45% Off Wireless Earbuds, Watches & ANC Headphones',
    ctaLabel: 'Shop Electronics',
    targetCategory: 'Electronics' as CategoryFilter,
  },
  {
    id: 'home-edition',
    titleLine1: 'Curated Living',
    titleLine2: '& Custom Prints',
    subtitle: 'Solid White Oak, Spanish Alabaster & Kitchen Essentials',
    ctaLabel: 'Explore Home',
    targetCategory: 'Home & Living' as CategoryFilter,
  },
];

const TOP_BRANDS = [
  { name: 'Apple', filterBrand: 'Apple' },
  { name: 'Samsung', filterBrand: 'Samsung' },
  { name: 'Nike', filterBrand: 'Nike' },
  { name: 'Adidas', filterBrand: 'Adidas' },
  { name: "L'Oréal", filterBrand: "L'Oréal" },
  { name: 'Xiaomi', filterBrand: 'Xiaomi' },
  { name: 'Sony', filterBrand: 'Sony' },
  { name: 'Sindhora Studio', filterBrand: 'Sindhora Studio' },
];

export default function App() {
  const [activeApp, setActiveApp] = useState<ActiveAppMode>(() => getInitialAppMode());
  const [products, setProducts] = useState<Product[]>(() => {
    const stored = readStorage<Product[]>(STORAGE_KEYS.products, PRODUCTS);
    return Array.isArray(stored) && stored.length > 0 ? stored : PRODUCTS;
  });
  const [cart, setCart] = useState<CartItem[]>(() => readStorage(STORAGE_KEYS.cart, []));
  const [savedIds, setSavedIds] = useState<string[]>(() =>
    readStorage(STORAGE_KEYS.saved, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage(STORAGE_KEYS.orders, [])
  );
  const [currency, setCurrency] = useState<Currency>(() =>
    readStorage(STORAGE_KEYS.currency, 'PKR')
  );
  const [resellerProfile, setResellerProfile] = useState<ResellerProfile>(() =>
    readStorage(STORAGE_KEYS.reseller, DEFAULT_RESELLER)
  );
  const [dashboardPictures, setDashboardPictures] = useState<DashboardPictures>(() => ({
    ...DEFAULT_DASHBOARD_PICTURES,
    ...readStorage<Partial<DashboardPictures>>(STORAGE_KEYS.dashboardPictures, {}),
  }));
  const [paymentAccounts, setPaymentAccounts] = useState<StorePaymentAccount[]>(() => {
    const stored = readStorage<StorePaymentAccount[]>(
      STORAGE_KEYS.paymentAccounts,
      DEFAULT_PAYMENT_ACCOUNTS
    );
    return Array.isArray(stored) && stored.length > 0 ? stored : DEFAULT_PAYMENT_ACCOUNTS;
  });
  const [deliveryConfig, setDeliveryConfig] = useState<DeliveryChargeConfig>(() =>
    sanitizeDeliveryChargeConfig(
      readStorage<Partial<DeliveryChargeConfig>>(
        STORAGE_KEYS.deliveryConfig,
        DEFAULT_DELIVERY_CONFIG
      )
    )
  );
  const [storeAds, setStoreAds] = useState<StoreAd[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.ads);
      if (raw !== null) {
        return sanitizeStoreAds(JSON.parse(raw));
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STORE_ADS;
  });
  const [dismissedTopAd, setDismissedTopAd] = useState(false);
  const [copiedAdPromoId, setCopiedAdPromoId] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [activeBrand, setActiveBrand] = useState<string | null>(null);
  const [showAllDeals, setShowAllDeals] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('bag');
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileAppOpen, setMobileAppOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');
  const [firestoreError, setFirestoreError] = useState<Error | null>(null);
  const cloudProfileReadyRef = useRef<string | null>(null);
  const initialCloudHydratedRef = useRef(false);
  const unsubscribeOrdersRef = useRef<(() => void) | undefined>(undefined);
  const latestPrefsRef = useRef({ currency, savedIds, resellerProfile });
  latestPrefsRef.current = { currency, savedIds, resellerProfile };
  const [baselineOrderNumbers, setBaselineOrderNumbers] = useState<Set<string>>(
    () => new Set(orders.map((o) => o.orderNumber))
  );
  const [compareIds, setCompareIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.compare, []).slice(0, 3)
  );
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [sharedRegistry, setSharedRegistry] = useState<{
    title?: string;
    ids: string[];
  } | null>(null);
  const [whatsappWidgetOpen, setWhatsappWidgetOpen] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState(
    'Hello Sindhora Helpline, I would like assistance with my order.'
  );
  const [copiedHelpline, setCopiedHelpline] = useState(false);

  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterDone, setNewsletterDone] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.currency, JSON.stringify(currency));
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.reseller,
        JSON.stringify(resellerProfile)
      );
    } catch {
      // ignore storage errors
    }
  }, [resellerProfile]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.compare, JSON.stringify(compareIds));
    } catch {
      // ignore storage errors
    }
  }, [compareIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore storage errors
    }
  }, [products]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.dashboardPictures,
        JSON.stringify(dashboardPictures)
      );
    } catch {
      // ignore storage errors
    }
  }, [dashboardPictures]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.activeApp, JSON.stringify(activeApp));
    } catch {
      // ignore storage errors
    }
    try {
      const manifestLink = document.querySelector('link[rel="manifest"]');
      if (manifestLink) {
        manifestLink.setAttribute(
          'href',
          activeApp === 'manage' ? '/manage-manifest.webmanifest' : '/manifest.json'
        );
      }
      const appleTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleTitle) {
        appleTitle.setAttribute(
          'content',
          activeApp === 'manage' ? 'Sindhora Manage' : 'Sindhora'
        );
      }
      document.title =
        activeApp === 'manage'
          ? 'Sindhora Manage — Store Admin & Orders Studio'
          : 'SINDHORA – Your One-Stop Online Shopping Destination';
    } catch {
      // ignore DOM errors
    }
  }, [activeApp]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.paymentAccounts,
        JSON.stringify(paymentAccounts)
      );
    } catch {
      // ignore storage errors
    }
  }, [paymentAccounts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.deliveryConfig,
        JSON.stringify(deliveryConfig)
      );
    } catch {
      // ignore storage errors
    }
  }, [deliveryConfig]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.ads, JSON.stringify(storeAds));
    } catch {
      // ignore storage errors
    }
  }, [storeAds]);

  useEffect(() => {
    fetchStorePaymentAccounts().then((cloudAccounts) => {
      if (cloudAccounts && cloudAccounts.length > 0) {
        setPaymentAccounts(cloudAccounts);
      }
    });
    fetchDeliveryChargeConfig().then((cloudDelivery) => {
      if (cloudDelivery) {
        setDeliveryConfig(cloudDelivery);
      }
    });
    fetchStoreAds().then((cloudAds) => {
      if (Array.isArray(cloudAds)) {
        setStoreAds(cloudAds);
      }
    });
  }, []);

  const activateCloudSync = async (user: FirebaseUser) => {
    if (!user.emailVerified) {
      cloudProfileReadyRef.current = null;
      initialCloudHydratedRef.current = false;
      if (unsubscribeOrdersRef.current) {
        unsubscribeOrdersRef.current();
        unsubscribeOrdersRef.current = undefined;
      }
      return;
    }

    if (cloudProfileReadyRef.current === user.uid && unsubscribeOrdersRef.current) {
      return;
    }

    if (unsubscribeOrdersRef.current) {
      unsubscribeOrdersRef.current();
      unsubscribeOrdersRef.current = undefined;
    }

    try {
      const prefs = latestPrefsRef.current;
      const cloudProfile = await ensureUserProfile(user, {
        currency: prefs.currency,
        savedIds: prefs.savedIds,
        resellerProfile: prefs.resellerProfile,
      });
      cloudProfileReadyRef.current = user.uid;

      if (cloudProfile.savedIds.length > 0) {
        setSavedIds((prev) => Array.from(new Set([...prev, ...cloudProfile.savedIds])).slice(0, 100));
      }
      if (cloudProfile.currency) {
        setCurrency(cloudProfile.currency);
      }
      if (
        cloudProfile.resellerProfile.enabled ||
        cloudProfile.resellerProfile.joiningFeePaid ||
        cloudProfile.resellerProfile.businessName
      ) {
        setResellerProfile(cloudProfile.resellerProfile);
      }

      unsubscribeOrdersRef.current = subscribeUserOrders(
        user.uid,
        (cloudOrders) => {
          if (!initialCloudHydratedRef.current) {
            initialCloudHydratedRef.current = true;
            if (cloudOrders.length > 0) {
              setBaselineOrderNumbers((prev) => {
                const next = new Set(prev);
                cloudOrders.forEach((o) => next.add(o.orderNumber));
                return next;
              });
            }
          }
          if (cloudOrders.length > 0) {
            setOrders((prev) => {
              const map = new Map<string, OrderRecord>();
              for (const o of cloudOrders) map.set(o.orderNumber, o);
              for (const o of prev) {
                if (!map.has(o.orderNumber)) map.set(o.orderNumber, o);
              }
              return Array.from(map.values());
            });
          }
        },
        (err) => {
          setFirestoreError(err);
        }
      );
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthReady(true);

      if (unsubscribeOrdersRef.current) {
        unsubscribeOrdersRef.current();
        unsubscribeOrdersRef.current = undefined;
      }

      if (!user || !user.emailVerified) {
        cloudProfileReadyRef.current = null;
        initialCloudHydratedRef.current = false;
        return;
      }

      await activateCloudSync(user);
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeOrdersRef.current) {
        unsubscribeOrdersRef.current();
        unsubscribeOrdersRef.current = undefined;
      }
    };
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sharedProductId = params.get('product');
      if (sharedProductId) {
        const match = products.find((p) => p.id === sharedProductId.trim());
        if (match) {
          setActiveApp('selling');
          setSelectedProduct(match);
        }
      }
      const wishlistParam = params.get('wishlist');
      if (!wishlistParam) return;
      const validIds = wishlistParam
        .split(',')
        .map((id) => id.trim())
        .filter((id) => products.some((p) => p.id === id));
      if (validIds.length > 0) {
        setSharedRegistry({
          title: params.get('registry')?.trim() || undefined,
          ids: validIds,
        });
        setActiveApp('selling');
        setDrawerTab('saved');
        setDrawerOpen(true);
      }
    } catch {
      // ignore URL parsing errors
    }
  }, [products]);

  const compareProducts = useMemo(
    () =>
      compareIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p)),
    [compareIds, products]
  );

  const totalBagCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const isFiltered =
    activeCategory !== 'All' ||
    Boolean(activeBrand) ||
    Boolean(searchQuery.trim()) ||
    showAllDeals;

  const displayedProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let list = products.filter((product) => {
      if (!isFiltered && !product.isBestDeal) return false;
      const matchesCat =
        activeCategory === 'All' || product.category === activeCategory;
      const matchesBrand = !activeBrand || product.brand === activeBrand;
      const matchesQuery =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.subtitle.toLowerCase().includes(query) ||
        product.brand.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      return matchesCat && matchesBrand && matchesQuery;
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => a.pricePkr - b.pricePkr);
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => b.pricePkr - a.pricePkr);
    } else if (sortBy === 'rating-desc') {
      list = [...list].sort((a, b) => b.rating - a.rating);
    } else if (sortBy === 'discount-desc') {
      list = [...list].sort(
        (a, b) => (b.discountPercent || 0) - (a.discountPercent || 0)
      );
    }
    return list;
  }, [products, activeCategory, activeBrand, searchQuery, sortBy, isFiltered]);

  const handleOpenDrawer = (tab: DrawerTab = 'bag') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
  };

  const handleSelectCategory = (cat: CategoryFilter) => {
    setActiveBrand(null);
    setActiveCategory(cat);
    if (cat !== 'All') {
      setShowAllDeals(true);
    } else {
      setShowAllDeals(false);
    }
  };

  const handleAddToCart = (
    productId: string,
    variantId: string,
    quantity = 1,
    customOptions?: { isCustomized?: boolean; customNote?: string }
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product || isProductOutOfStock(product)) return;
    const maxAllowed = Math.min(20, getProductStockCount(product));
    const cleanNote = customOptions?.customNote?.trim().slice(0, 160) || '';
    const itemIsCustomized = Boolean(
      product.isCustomizable || customOptions?.isCustomized || cleanNote
    );

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) => item.productId === productId && item.variantId === variantId
      );
      if (existingIndex >= 0) {
        const next = [...prev];
        const existing = next[existingIndex];
        const mergedCustomized = Boolean(existing.isCustomized || itemIsCustomized);
        const mergedNote = cleanNote || existing.customNote;
        next[existingIndex] = {
          ...existing,
          quantity: Math.min(maxAllowed, existing.quantity + quantity),
          ...(mergedCustomized ? { isCustomized: true } : {}),
          ...(mergedNote ? { customNote: mergedNote } : {}),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId,
          variantId,
          quantity: Math.min(maxAllowed, quantity),
          ...(itemIsCustomized ? { isCustomized: true } : {}),
          ...(cleanNote ? { customNote: cleanNote } : {}),
        },
      ];
    });
  };

  const handleDirectPlaceOrder = (
    productId: string,
    variantId: string,
    quantity = 1,
    customOptions?: { isCustomized?: boolean; customNote?: string }
  ) => {
    const product = products.find((p) => p.id === productId);
    if (!product || isProductOutOfStock(product)) return;
    handleAddToCart(productId, variantId, quantity, customOptions);
    handleOpenDrawer('checkout');
  };

  const handleUpdateQuantity = (
    productId: string,
    variantId: string,
    quantity: number
  ) => {
    if (quantity <= 0) {
      handleRemoveCartItem(productId, variantId);
      return;
    }
    const product = products.find((p) => p.id === productId);
    const maxAllowed = product ? Math.min(20, Math.max(1, getProductStockCount(product))) : 20;
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId && item.variantId === variantId
          ? { ...item, quantity: Math.min(maxAllowed, quantity) }
          : item
      )
    );
  };

  const handleRemoveCartItem = (productId: string, variantId: string) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variantId === variantId)
      )
    );
  };

  const handleToggleSave = (productId: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
      if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
        updateCloudUserPreferences(currentUser.uid, { savedIds: next }).catch((err) =>
          setFirestoreError(err instanceof Error ? err : new Error(String(err)))
        );
      }
      return next;
    });
  };

  const handleCurrencyChange = (nextCurrency: Currency) => {
    setCurrency(nextCurrency);
    if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
      updateCloudUserPreferences(currentUser.uid, { currency: nextCurrency }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleResellerChange = (nextProfile: ResellerProfile) => {
    setResellerProfile(nextProfile);
    if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
      updateCloudUserPreferences(currentUser.uid, { resellerProfile: nextProfile }).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, productId];
    });
  };

  const handleAddSavedToCart = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    const variantId = product.variants?.[0]?.id || 'default';
    handleAddToCart(product.id, variantId, 1);
  };

  const handlePlaceOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setProducts((prev) =>
      prev.map((product) => {
        const orderedQty = order.items
          .filter((item) => item.productId === product.id)
          .reduce((sum, item) => sum + item.quantity, 0);
        if (orderedQty <= 0) return product;
        const nextStock = Math.max(0, getProductStockCount(product) - orderedQty);
        const nextAvailability: Product['availability'] =
          nextStock === 0
            ? 'Out of Stock'
            : nextStock <= 5
            ? 'Limited Edition'
            : 'In Stock';
        return {
          ...product,
          stockCount: nextStock,
          availability: nextAvailability,
        };
      })
    );
    setCart([]);
    if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
      saveOrderToCloud(currentUser.uid, order).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const mapFirebaseAuthError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (raw.includes('auth/operation-not-allowed')) {
      return 'Email/Password login is not enabled yet in Firebase Console. Open project gen-lang-client-0444259169 -> Authentication -> Sign-in method -> Email/Password -> Enable, or use Continue with Google.';
    }
    if (
      raw.includes('auth/invalid-credential') ||
      raw.includes('auth/wrong-password') ||
      raw.includes('auth/user-not-found') ||
      raw.includes('auth/invalid-login-credentials')
    ) {
      return 'Incorrect email or password. Please double-check your details or use Reset Password.';
    }
    if (raw.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Switch to Sign In or Reset Password.';
    }
    if (raw.includes('auth/weak-password')) {
      return 'Password must be at least 6 characters long.';
    }
    if (raw.includes('auth/invalid-email')) {
      return 'Please enter a valid email address.';
    }
    if (raw.includes('auth/too-many-requests')) {
      return 'Too many attempts detected. Please wait a minute and try again.';
    }
    if (raw.includes('auth/requires-recent-login')) {
      return 'For security, please sign out and sign back in before adding a password.';
    }
    if (raw.includes('auth/provider-already-linked')) {
      return 'An Email & Password login is already linked to this account.';
    }
    if (raw.includes('auth/credential-already-in-use')) {
      return 'That email credential is already associated with another account.';
    }
    if (raw.includes('popup-closed-by-user')) {
      return 'Sign-in popup was closed before completing.';
    }
    if (raw.includes('popup-blocked')) {
      return 'Pop-up blocked by browser. Please allow pop-ups for this site and try again.';
    }
    return raw || 'Could not complete authentication. Please try again.';
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
      setLoginModalOpen(false);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailSignIn = async (email: string, password: string) => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      const signedInUser = await signInWithEmailPassword(email, password);
      setCurrentUser(signedInUser);
      if (signedInUser.emailVerified) {
        await activateCloudSync(signedInUser);
        setLoginModalOpen(false);
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailSignUp = async (displayName: string, email: string, password: string) => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      const createdUser = await signUpWithEmailPassword(displayName, email, password);
      setCurrentUser(createdUser);
      if (createdUser.emailVerified) {
        await activateCloudSync(createdUser);
        setLoginModalOpen(false);
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePasswordReset = async (email: string) => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await sendPasswordReset(email);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleResendVerification = async () => {
    if (!currentUser) return;
    setAuthError('');
    setIsSigningIn(true);
    try {
      await resendVerificationEmail(currentUser);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRefreshVerification = async () => {
    if (!currentUser) return;
    setAuthError('');
    setIsSigningIn(true);
    try {
      const refreshed = await refreshAuthUser(currentUser);
      setCurrentUser(refreshed);
      if (refreshed.emailVerified) {
        await activateCloudSync(refreshed);
        setLoginModalOpen(false);
      } else {
        setAuthError(
          'Email is not verified yet. Please click the verification link in your inbox and try again.'
        );
      }
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleLinkPassword = async (email: string, password: string) => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      const updatedUser = await linkEmailPasswordToCurrentUser(email, password);
      setCurrentUser(updatedUser);
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError('');
    setIsSigningIn(true);
    try {
      await signOutAccount();
    } catch (err) {
      setAuthError(mapFirebaseAuthError(err));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSwitchApp = (mode: ActiveAppMode) => {
    setActiveApp(mode);
    setDrawerOpen(false);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('app', mode);
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    } catch {
      // ignore URL errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateOrder = (orderNumber: string, patch: Partial<OrderRecord>) => {
    setOrders((prev) =>
      prev.map((order) => (order.orderNumber === orderNumber ? { ...order, ...patch } : order))
    );
    if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
      updateOrderInCloud(currentUser.uid, orderNumber, patch).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleAddProduct = (product: Product) => {
    setProducts((prev) => [product, ...prev]);
  };

  const handleUpdateProduct = (productId: string, patch: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...patch } : p))
    );
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  const handleResetProducts = () => {
    setProducts(PRODUCTS);
  };

  const handleUpdateDashboardPictures = (patch: Partial<DashboardPictures>) => {
    setDashboardPictures((prev) => ({ ...prev, ...patch }));
  };

  const handleResetDashboardPictures = () => {
    setDashboardPictures(DEFAULT_DASHBOARD_PICTURES);
  };

  const handleSavePaymentAccounts = (nextAccounts: StorePaymentAccount[]) => {
    const cleanList =
      nextAccounts.length > 0 ? nextAccounts : DEFAULT_PAYMENT_ACCOUNTS;
    setPaymentAccounts(cleanList);
    if (
      currentUser &&
      currentUser.emailVerified &&
      currentUser.email === 'khokharkashif572@gmail.com'
    ) {
      saveStorePaymentAccountsToCloud(cleanList).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleResetPaymentAccounts = () => {
    handleSavePaymentAccounts(DEFAULT_PAYMENT_ACCOUNTS);
  };

  const handleSaveDeliveryConfig = (nextConfig: DeliveryChargeConfig) => {
    const cleanConfig = sanitizeDeliveryChargeConfig(nextConfig);
    setDeliveryConfig(cleanConfig);
    if (
      currentUser &&
      currentUser.emailVerified &&
      currentUser.email === 'khokharkashif572@gmail.com'
    ) {
      saveDeliveryChargeConfigToCloud(cleanConfig).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleResetDeliveryConfig = () => {
    handleSaveDeliveryConfig(DEFAULT_DELIVERY_CONFIG);
  };

  const handleSaveStoreAds = (nextAds: StoreAd[]) => {
    const cleanAds = sanitizeStoreAds(nextAds);
    setStoreAds(cleanAds);
    setDismissedTopAd(false);
    if (
      currentUser &&
      currentUser.emailVerified &&
      currentUser.email === 'khokharkashif572@gmail.com'
    ) {
      saveStoreAdsToCloud(cleanAds).catch((err) =>
        setFirestoreError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  };

  const handleResetStoreAds = () => {
    handleSaveStoreAds(DEFAULT_STORE_ADS);
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('deals-catalog');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAdClick = (ad: StoreAd) => {
    setStoreAds((prev) =>
      prev.map((item) =>
        item.id === ad.id ? { ...item, clicks: (item.clicks || 0) + 1 } : item
      )
    );
    if (ad.targetProductId) {
      const targetProduct = products.find((p) => p.id === ad.targetProductId);
      if (targetProduct) {
        setSelectedProduct(targetProduct);
        return;
      }
    }
    if (ad.targetCategory && ad.targetCategory !== 'All') {
      handleSelectCategory(ad.targetCategory);
    } else {
      setActiveBrand(null);
      setActiveCategory('All');
      setShowAllDeals(true);
    }
    scrollToCatalog();
  };

  const handleCopyAdPromo = (ad: StoreAd) => {
    if (!ad.promoCode) return;
    navigator.clipboard?.writeText(ad.promoCode).catch(() => {});
    setCopiedAdPromoId(ad.id);
    window.setTimeout(() => setCopiedAdPromoId(null), 1600);
  };

  const activeTopAds = useMemo(
    () => storeAds.filter((ad) => ad.active && ad.placement === 'top_banner'),
    [storeAds]
  );
  const activeHeroSpotlightAds = useMemo(
    () => storeAds.filter((ad) => ad.active && ad.placement === 'hero_spotlight'),
    [storeAds]
  );
  const activeCatalogStripAds = useMemo(
    () => storeAds.filter((ad) => ad.active && ad.placement === 'catalog_strip'),
    [storeAds]
  );

  const currentSlide = HERO_SLIDES[heroSlideIndex];
  const currentHeroPhoto =
    currentSlide.id === 'electronics-drop'
      ? dashboardPictures.heroAudio
      : currentSlide.id === 'home-edition'
      ? dashboardPictures.heroLiving
      : dashboardPictures.heroLuxury;

  const newOrdersSinceRefresh = useMemo(
    () => orders.filter((o) => !baselineOrderNumbers.has(o.orderNumber)),
    [orders, baselineOrderNumbers]
  );

  const handleRefreshOrdersFromCloud = async () => {
    if (!currentUser || !currentUser.emailVerified) return;
    try {
      const cloudOrders = await fetchUserOrdersFromServer(currentUser.uid);
      if (cloudOrders.length > 0) {
        setOrders((prev) => {
          const map = new Map<string, OrderRecord>();
          for (const o of cloudOrders) map.set(o.orderNumber, o);
          for (const o of prev) {
            if (!map.has(o.orderNumber)) map.set(o.orderNumber, o);
          }
          return Array.from(map.values());
        });
      }
    } catch (err) {
      setFirestoreError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  if (firestoreError) {
    throw firestoreError;
  }

  if (activeApp === 'manage') {
    return (
      <>
        <ManageApp
          products={products}
          orders={orders}
          newOrders={newOrdersSinceRefresh}
          currency={currency}
          resellerProfile={resellerProfile}
          user={currentUser}
          dashboardPictures={dashboardPictures}
          paymentAccounts={paymentAccounts}
          deliveryConfig={deliveryConfig}
          storeAds={storeAds}
          onToggleCurrency={handleCurrencyChange}
          onSwitchToSelling={() => handleSwitchApp('selling')}
          onOpenMobileApp={() => setMobileAppOpen(true)}
          onOpenLogin={() => {
            setAuthError('');
            setLoginModalOpen(true);
          }}
          onRefreshOrders={handleRefreshOrdersFromCloud}
          onUpdateOrder={handleUpdateOrder}
          onAddProduct={handleAddProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onResetProducts={handleResetProducts}
          onUpdateDashboardPictures={handleUpdateDashboardPictures}
          onResetDashboardPictures={handleResetDashboardPictures}
          onSavePaymentAccounts={handleSavePaymentAccounts}
          onResetPaymentAccounts={handleResetPaymentAccounts}
          onSaveDeliveryConfig={handleSaveDeliveryConfig}
          onResetDeliveryConfig={handleResetDeliveryConfig}
          onSaveStoreAds={handleSaveStoreAds}
          onResetStoreAds={handleResetStoreAds}
        />
        <MobileAppModal
          isOpen={mobileAppOpen}
          activeApp={activeApp}
          onClose={() => setMobileAppOpen(false)}
        />
        <LoginModal
          isOpen={loginModalOpen}
          activeApp={activeApp}
          user={currentUser}
          authReady={authReady}
          isSigningIn={isSigningIn}
          authError={authError}
          onClose={() => setLoginModalOpen(false)}
          onGoogleSignIn={handleGoogleSignIn}
          onEmailSignIn={handleEmailSignIn}
          onEmailSignUp={handleEmailSignUp}
          onPasswordReset={handlePasswordReset}
          onResendVerification={handleResendVerification}
          onRefreshVerification={handleRefreshVerification}
          onLinkPassword={handleLinkPassword}
          onSignOut={handleSignOut}
        />
        <OfflineIndicator />
        <PWAInstallBanner onOpenModal={() => setMobileAppOpen(true)} />
        <ServiceWorkerUpdateToast />
      </>
    );
  }

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#F8F8F8] text-[#141413] pb-16 md:pb-0">
      <Header
        cartCount={totalBagCount}
        wishlistCount={savedIds.length}
        currency={currency}
        resellerEnabled={resellerProfile.enabled}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        user={currentUser}
        onSearchChange={(val) => {
          setSearchQuery(val);
          if (val.trim()) setShowAllDeals(true);
        }}
        onToggleCurrency={handleCurrencyChange}
        onSelectCategory={handleSelectCategory}
        onOpenCart={handleOpenDrawer}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenMobileApp={() => setMobileAppOpen(true)}
        onOpenManageApp={() => handleSwitchApp('manage')}
        onOpenLogin={() => {
          setAuthError('');
          setLoginModalOpen(true);
        }}
      />

      {/* Top Promotional Ad Strip */}
      {activeTopAds.length > 0 && !dismissedTopAd && (() => {
        const topAd = activeTopAds[0];
        const barClasses =
          topAd.bgTheme === 'gold'
            ? 'bg-[#FAF3E0] text-[#141413] border-b border-[#E5B54F]/50'
            : topAd.bgTheme === 'emerald'
            ? 'bg-[#132A22] text-white border-b border-[#1C3D32]'
            : 'bg-[#121215] text-white border-b border-white/10';
        return (
          <div className={barClasses} role="region" aria-label="Promotional announcement">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    topAd.bgTheme === 'gold'
                      ? 'bg-[#111111] text-[#E5B54F]'
                      : 'bg-[#E5B54F] text-[#111111]'
                  }`}
                >
                  <Megaphone className="w-3 h-3" />
                  <span>{topAd.badge}</span>
                </span>
                <span className="font-semibold truncate">{topAd.title}</span>
                {topAd.subtitle && (
                  <span
                    className={`hidden md:inline truncate ${
                      topAd.bgTheme === 'gold' ? 'text-[#5C5446]' : 'text-[#CFCAC0]'
                    }`}
                  >
                    {topAd.subtitle}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {topAd.promoCode && (
                  <button
                    type="button"
                    onClick={() => handleCopyAdPromo(topAd)}
                    className={`px-2 py-1 rounded border text-[11px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      topAd.bgTheme === 'gold'
                        ? 'bg-white border-[#D6C39A] text-[#141413]'
                        : 'bg-white/10 border-white/20 text-[#F3D787]'
                    }`}
                  >
                    {copiedAdPromoId === topAd.id ? (
                      <>
                        <Check className="w-3 h-3 text-[#4ADE80]" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>{topAd.promoCode}</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleAdClick(topAd)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    topAd.bgTheme === 'gold'
                      ? 'bg-[#111111] hover:bg-[#27272B] text-[#E5B54F]'
                      : 'bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111]'
                  }`}
                >
                  <span>{topAd.ctaLabel}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setDismissedTopAd(true)}
                  aria-label="Dismiss promotional banner"
                  className={`w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                    topAd.bgTheme === 'gold'
                      ? 'text-[#5C5446] hover:bg-black/5'
                      : 'text-[#9A968E] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 space-y-6">
        {/* SECTION 1: Left Category Sidebar + Dark Luxury Hero Carousel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Desktop Left Category Sidebar */}
          <aside className="hidden lg:flex lg:col-span-3 xl:col-span-2 bg-white border border-[#EAEAEA] rounded-xl py-2 flex-col justify-between">
            <ul className="divide-y divide-[#F3F3F3]">
              {CATEGORY_LIST.map((category) => {
                const isSelected = activeCategory === category;
                return (
                  <li key={category}>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory(category);
                        scrollToCatalog();
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#FFF9EB] text-[#A6761E] font-semibold'
                          : 'text-[#222222] hover:bg-[#F7F7F7]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2.5 truncate">
                        {getCategoryIcon(category)}
                        <span className="truncate">{category}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#999999] shrink-0" />
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBrand(null);
                    setActiveCategory('All');
                    setShowAllDeals(true);
                    scrollToCatalog();
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-[#222222] hover:bg-[#F7F7F7] transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <LayoutGrid className="w-4 h-4 text-[#A6761E]" />
                    <span>More Categories</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#999999]" />
                </button>
              </li>
            </ul>
          </aside>

          {/* Hero Luxury Carousel Banner */}
          <div className="lg:col-span-9 xl:col-span-10 relative rounded-xl overflow-hidden bg-[#0D0D0E] text-white min-h-[250px] sm:min-h-[340px] flex items-center border border-[#222225]">
            {/* Warm golden atmospheric gradient */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle at 72% 45%, rgba(229,181,79,0.22) 0%, rgba(13,13,14,0.92) 60%, #0D0D0E 100%)',
              }}
            />

            <div className="relative z-10 w-full grid grid-cols-1 md:grid-cols-12 items-center gap-4 px-6 sm:px-12 py-8">
              <div className="md:col-span-6 space-y-4">
                <SindhoraCrestLogo size="lg" />

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium leading-[1.12] text-white">
                  {currentSlide.titleLine1}
                  <br />
                  <span className="text-[#F3D787]">{currentSlide.titleLine2}</span>
                </h1>

                <p className="text-xs sm:text-sm text-[#D0CCC2]">
                  {currentSlide.subtitle}
                </p>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      handleSelectCategory(currentSlide.targetCategory);
                      if (currentSlide.targetCategory === 'All') {
                        setShowAllDeals(true);
                      }
                      scrollToCatalog();
                    }}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs sm:text-sm font-semibold rounded-full transition-colors cursor-pointer"
                  >
                    <span>{currentSlide.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="md:col-span-6 h-[200px] sm:h-[268px] flex items-center justify-center">
                <div className="relative w-full h-full rounded-xl overflow-hidden border border-[#E5B54F]/35 shadow-2xl bg-[#141416]">
                  <img
                    key={currentHeroPhoto}
                    src={currentHeroPhoto}
                    alt={`${currentSlide.titleLine1} ${currentSlide.titleLine2}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'linear-gradient(120deg, rgba(13,13,14,0.22) 0%, rgba(13,13,14,0.02) 45%, rgba(229,181,79,0.12) 100%)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Carousel Controls */}
            <button
              type="button"
              aria-label="Previous hero slide"
              onClick={() =>
                setHeroSlideIndex((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next hero slide"
              onClick={() => setHeroSlideIndex((i) => (i + 1) % HERO_SLIDES.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {HERO_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Go to slide ${idx + 1}`}
                  onClick={() => setHeroSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    heroSlideIndex === idx ? 'w-5 bg-[#E5B54F]' : 'w-2 bg-white/35'
                  }`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 2: 5-Column Trust & Value Bar */}
        <section className="hidden sm:grid grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            {
              icon: <Truck className="w-5 h-5 text-[#A6761E]" />,
              title:
                deliveryConfig.feePerOrderPkr <= 0
                  ? 'Free Delivery'
                  : 'Delivery Charges',
              sub:
                deliveryConfig.feePerOrderPkr <= 0
                  ? 'On All Orders'
                  : deliveryConfig.chargeType === 'threshold'
                  ? `Free Over ${formatCurrency(deliveryConfig.freeAbovePkr, currency)}`
                  : `${formatCurrency(deliveryConfig.feePerOrderPkr, currency)} Per Order`,
            },
            {
              icon: <ShieldCheck className="w-5 h-5 text-[#A6761E]" />,
              title: 'Secure Payments',
              sub: '100% Secure',
            },
            {
              icon: <RotateCcw className="w-5 h-5 text-[#A6761E]" />,
              title: 'Easy Returns',
              sub: 'Within 30 Days',
            },
            {
              icon: <Headphones className="w-5 h-5 text-[#A6761E]" />,
              title: '24/7 Helpline',
              sub: 'WhatsApp & Phone',
              onClick: () => setHelpOpen(true),
            },
            {
              icon: <Gift className="w-5 h-5 text-[#A6761E]" />,
              title: 'Exclusive Offers',
              sub: 'Save More',
            },
          ].map((perk) =>
            perk.onClick ? (
              <button
                key={perk.title}
                type="button"
                onClick={perk.onClick}
                className="bg-white border border-[#EAEAEA] hover:border-[#E5B54F] rounded-xl px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-[#FFF7E6] flex items-center justify-center shrink-0">
                  {perk.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141413] truncate">{perk.title}</p>
                  <p className="text-[11px] text-[#666666] truncate">{perk.sub}</p>
                </div>
              </button>
            ) : (
              <div
                key={perk.title}
                className="bg-white border border-[#EAEAEA] rounded-xl px-4 py-3 flex items-center gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-[#FFF7E6] flex items-center justify-center shrink-0">
                  {perk.icon}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#141413] truncate">{perk.title}</p>
                  <p className="text-[11px] text-[#666666] truncate">{perk.sub}</p>
                </div>
              </div>
            )
          )}
        </section>

        {/* SPONSORED SPOTLIGHT ADS */}
        {activeHeroSpotlightAds.length > 0 && (
          <section
            aria-label="Sponsored Storefront Highlights"
            className={`grid gap-4 ${
              activeHeroSpotlightAds.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {activeHeroSpotlightAds.map((ad) => {
              const isGold = ad.bgTheme === 'gold';
              const isEmerald = ad.bgTheme === 'emerald';
              const containerBg = isGold
                ? 'bg-[#FAF3E0] text-[#141413] border-[#E5B54F]/55'
                : isEmerald
                ? 'bg-[#132A22] text-white border-[#1C3D32]'
                : 'bg-[#0D0D0E] text-white border-[#242428]';
              return (
                <div
                  key={ad.id}
                  className={`relative rounded-xl overflow-hidden border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${containerBg}`}
                >
                  {ad.imageUrl && (
                    <>
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover opacity-30"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: isGold
                            ? 'linear-gradient(95deg, rgba(250,243,224,0.96) 0%, rgba(250,243,224,0.86) 60%, rgba(250,243,224,0.62) 100%)'
                            : isEmerald
                            ? 'linear-gradient(95deg, rgba(19,42,34,0.96) 0%, rgba(19,42,34,0.84) 60%, rgba(19,42,34,0.62) 100%)'
                            : 'linear-gradient(95deg, rgba(13,13,14,0.96) 0%, rgba(13,13,14,0.84) 60%, rgba(13,13,14,0.62) 100%)',
                        }}
                      />
                    </>
                  )}

                  <div className="relative z-10 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isGold
                            ? 'bg-[#111111] text-[#E5B54F]'
                            : 'bg-[#E5B54F] text-[#111111]'
                        }`}
                      >
                        <Megaphone className="w-3 h-3" />
                        <span>{ad.badge}</span>
                      </span>
                      <span
                        className={`text-[10px] font-medium uppercase tracking-wider ${
                          isGold ? 'text-[#73644B]' : 'text-[#9A968E]'
                        }`}
                      >
                        Ad
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-medium leading-snug">
                      {ad.title}
                    </h3>
                    {ad.subtitle && (
                      <p
                        className={`text-xs max-w-xl leading-relaxed ${
                          isGold ? 'text-[#4B4437]' : 'text-[#D0CCC2]'
                        }`}
                      >
                        {ad.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="relative z-10 flex items-center gap-2 flex-wrap shrink-0">
                    {ad.promoCode && (
                      <button
                        type="button"
                        onClick={() => handleCopyAdPromo(ad)}
                        className={`h-9 px-3 rounded-lg border text-xs font-mono font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                          isGold
                            ? 'bg-white border-[#D6C39A] text-[#141413]'
                            : 'bg-white/10 border-white/20 text-[#F3D787]'
                        }`}
                      >
                        {copiedAdPromoId === ad.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Code: {ad.promoCode}</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAdClick(ad)}
                      className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                        isGold
                          ? 'bg-[#111111] hover:bg-[#27272B] text-[#E5B54F]'
                          : 'bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111]'
                      }`}
                    >
                      <span>{ad.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* SECTION 3: Shop by Category */}
        <section id="categories-grid" className="space-y-3.5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base sm:text-lg font-bold text-[#141413]">
              Shop by Category
            </h2>
            <button
              type="button"
              onClick={() => {
                setActiveBrand(null);
                setActiveCategory('All');
                setShowAllDeals(true);
                scrollToCatalog();
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#555555] hover:text-[#111111] cursor-pointer whitespace-nowrap"
            >
              <span>View All Categories</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-3.5">
            {CATEGORY_LIST.map((category) => {
              const selected = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => {
                    handleSelectCategory(category);
                    scrollToCatalog();
                  }}
                  className={`group bg-white border rounded-xl p-2.5 sm:p-3 flex flex-col items-center text-center transition-all cursor-pointer ${
                    selected
                      ? 'border-[#E5B54F] ring-1 ring-[#E5B54F]'
                      : 'border-[#EAEAEA] hover:border-[#D0D0D0] hover:-translate-y-0.5'
                  }`}
                >
                  <div className="w-full aspect-square max-h-[82px] rounded-lg bg-[#F7F7F7] overflow-hidden flex items-center justify-center mb-2">
                    {category === 'Home & Living' ? (
                      <img
                        src={dashboardPictures.heroLiving}
                        alt="Home & Living"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ProductVectorVisual type={getCategoryVectorType(category)} />
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-[#222222] leading-tight line-clamp-2">
                    {category}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECTION 4: Today's Best Deals / Filterable Catalog */}
        <section id="deals-catalog" className="space-y-4 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Flame className="w-5 h-5 text-[#D93829] fill-[#F97316]" />
              <h2 className="text-base sm:text-lg font-bold text-[#141413]">
                {activeBrand
                  ? `${activeBrand} Collection`
                  : activeCategory !== 'All'
                  ? activeCategory
                  : showAllDeals
                  ? 'All Studio Products'
                  : "Today's Best Deals"}
              </h2>
              {isFiltered && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setActiveBrand(null);
                    setSearchQuery('');
                    setShowAllDeals(false);
                    setSortBy('featured');
                  }}
                  className="text-xs font-medium text-[#A6761E] hover:underline cursor-pointer ml-1"
                >
                  Reset to Top Deals
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="h-9 px-3 text-xs font-medium bg-white border border-[#E5E5E5] rounded-lg text-[#141413] focus:outline-none cursor-pointer"
              >
                <option value="featured">Sort: Featured</option>
                <option value="discount-desc">Biggest Discount</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Highest Rated</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  setActiveBrand(null);
                  setActiveCategory('All');
                  setShowAllDeals((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#555555] hover:text-[#111111] whitespace-nowrap cursor-pointer"
              >
                <span>{showAllDeals ? 'Show Top Deals' : 'View All Deals'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {displayedProducts.length === 0 ? (
            <div className="bg-white border border-[#EAEAEA] rounded-xl py-14 text-center">
              <p className="font-display text-lg text-[#141413]">
                No products matched your search
              </p>
              <p className="text-xs text-[#666666] mt-1">
                Try another keyword or explore all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setActiveBrand(null);
                  setSearchQuery('');
                  setShowAllDeals(true);
                }}
                className="mt-4 px-5 py-2 bg-[#111111] text-white text-xs font-semibold rounded-md cursor-pointer"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
              {displayedProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={currency}
                  isSaved={savedIds.includes(product.id)}
                  isCompared={compareIds.includes(product.id)}
                  compareDisabled={compareIds.length >= 3}
                  onToggleSave={handleToggleSave}
                  onToggleCompare={handleToggleCompare}
                  onSelectProduct={setSelectedProduct}
                  onQuickAdd={(productId, variantId) =>
                    handleAddToCart(productId, variantId, 1)
                  }
                  onPlaceOrder={(productId, variantId) =>
                    handleDirectPlaceOrder(productId, variantId, 1)
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* INLINE CATALOG SPONSORED ADS */}
        {activeCatalogStripAds.length > 0 && (
          <section
            aria-label="Sponsored Catalog Promotions"
            className={`grid gap-4 pt-1 ${
              activeCatalogStripAds.length > 1 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {activeCatalogStripAds.map((ad) => {
              const isGold = ad.bgTheme === 'gold';
              const isEmerald = ad.bgTheme === 'emerald';
              return (
                <div
                  key={ad.id}
                  className={`relative rounded-xl overflow-hidden border p-5 flex items-center justify-between gap-4 ${
                    isGold
                      ? 'bg-[#FAF3E0] text-[#141413] border-[#E5B54F]/55'
                      : isEmerald
                      ? 'bg-[#132A22] text-white border-[#1C3D32]'
                      : 'bg-[#111114] text-white border-[#27272A]'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {ad.imageUrl && (
                      <img
                        src={ad.imageUrl}
                        alt={ad.title}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg object-cover shrink-0 border border-white/15"
                      />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            isGold
                              ? 'bg-[#111111] text-[#E5B54F]'
                              : 'bg-[#E5B54F] text-[#111111]'
                          }`}
                        >
                          {ad.badge}
                        </span>
                        {ad.promoCode && (
                          <button
                            type="button"
                            onClick={() => handleCopyAdPromo(ad)}
                            className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              isGold
                                ? 'bg-white border-[#D6C39A] text-[#141413]'
                                : 'bg-white/10 border-white/20 text-[#F3D787]'
                            }`}
                          >
                            {copiedAdPromoId === ad.id ? 'Copied!' : ad.promoCode}
                          </button>
                        )}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold leading-snug truncate">
                        {ad.title}
                      </h3>
                      {ad.subtitle && (
                        <p
                          className={`text-xs line-clamp-2 ${
                            isGold ? 'text-[#4B4437]' : 'text-[#CFCAC0]'
                          }`}
                        >
                          {ad.subtitle}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAdClick(ad)}
                    className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                      isGold
                        ? 'bg-[#111111] hover:bg-[#27272B] text-[#E5B54F]'
                        : 'bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111]'
                    }`}
                  >
                    <span>{ad.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {/* SECTION 5: 3 Promotional Category Banners */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          {/* Banner 1: Electronics */}
          <div className="rounded-xl overflow-hidden relative bg-[#0B111E] text-white p-6 flex items-center justify-between gap-4 min-h-[146px]">
            <img
              src={dashboardPictures.heroAudio}
              alt="Electronics and smart wearables"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-45"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(11,17,30,0.92) 0%, rgba(11,17,30,0.68) 60%, rgba(11,17,30,0.28) 100%)',
              }}
            />
            <div className="relative z-10 space-y-1.5">
              <p className="text-[11px] font-medium text-[#93C5FD]">Latest</p>
              <h3 className="text-xl font-bold leading-tight">Electronics</h3>
              <p className="text-xs text-[#CBD5E1]">Up to 50% OFF</p>
              <button
                type="button"
                onClick={() => {
                  handleSelectCategory('Electronics');
                  scrollToCatalog();
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Banner 2: Fashion */}
          <div className="rounded-xl overflow-hidden relative bg-[#D8A38C] text-[#141413] p-6 flex items-center justify-between gap-4 min-h-[146px]">
            <img
              src={dashboardPictures.bannerFashion}
              alt="Trendy fashion essentials"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-50"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(244,230,221,0.92) 0%, rgba(232,199,182,0.72) 58%, rgba(216,163,140,0.25) 100%)',
              }}
            />
            <div className="relative z-10 space-y-1.5">
              <h3 className="text-xl font-bold leading-tight">Trendy Fashion</h3>
              <p className="text-xs text-[#3B261D]">Styles for Everyone</p>
              <button
                type="button"
                onClick={() => {
                  handleSelectCategory('Fashion');
                  scrollToCatalog();
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#111111] hover:bg-[#2A2A2E] text-white text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Banner 3: Home & Living */}
          <div className="rounded-xl overflow-hidden relative bg-[#D5D1A5] text-[#141413] p-6 flex items-center justify-between gap-4 min-h-[146px]">
            <img
              src={dashboardPictures.heroLiving}
              alt="Beautiful Home interior"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(246,243,233,0.92) 0%, rgba(232,226,204,0.72) 58%, rgba(213,209,165,0.2) 100%)',
              }}
            />
            <div className="relative z-10 space-y-1.5">
              <h3 className="text-xl font-bold leading-tight">Beautiful Home</h3>
              <p className="text-xs text-[#2D2C22]">Better Living</p>
              <button
                type="button"
                onClick={() => {
                  handleSelectCategory('Home & Living');
                  scrollToCatalog();
                }}
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#A6761E] hover:bg-[#8C6115] text-white text-xs font-semibold rounded-full transition-colors cursor-pointer"
              >
                <span>Shop Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* SECTION 6: Top Brands */}
        <section className="pt-2 pb-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold text-[#141413]">Top Brands</h2>
            <button
              type="button"
              onClick={() => {
                setActiveBrand(null);
                setActiveCategory('All');
                setShowAllDeals(true);
                scrollToCatalog();
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#555555] hover:text-[#111111] cursor-pointer"
            >
              <span>View All Brands</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white border border-[#EAEAEA] rounded-xl px-4 py-4 grid grid-cols-4 lg:grid-cols-8 gap-3 items-center">
            {TOP_BRANDS.map((brand) => {
              const selected = activeBrand === brand.filterBrand;
              return (
                <button
                  key={brand.name}
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setActiveBrand(selected ? null : brand.filterBrand);
                    setShowAllDeals(true);
                    scrollToCatalog();
                  }}
                  className={`py-2 px-2 rounded-lg text-center text-xs sm:text-sm font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap truncate ${
                    selected
                      ? 'bg-[#111111] text-[#E5B54F]'
                      : 'text-[#27272A] hover:bg-[#F7F7F7]'
                  }`}
                >
                  {brand.name === 'Apple' ? (
                    <span className="inline-flex items-center gap-1">
                      <Apple className="w-4 h-4 fill-current" />
                      <span>Apple</span>
                    </span>
                  ) : (
                    brand.name
                  )}
                </button>
              );
            })}
          </div>
        </section>
        {/* SECTION 7: Why Shop with SINDHORA */}
        <section className="pt-2 pb-4">
          <div className="bg-white border border-[#EAEAEA] rounded-2xl overflow-hidden shadow-xs">
            {/* Dark Luxury Brand Banner */}
            <div className="relative bg-[#0D0D0E] text-white px-6 sm:px-10 py-8 sm:py-10 overflow-hidden">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 85% 20%, rgba(229,181,79,0.22) 0%, rgba(13,13,14,0.92) 58%, #0D0D0E 100%)',
                }}
              />
              <div className="relative z-10 max-w-3xl space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E5B54F]">
                  SINDHORA – Your One-Stop Online Shopping Destination
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-medium leading-snug text-white">
                  Welcome to SINDHORA, where shopping meets convenience, quality, and style!
                </h2>
                <p className="text-xs sm:text-sm text-[#D0CCC2] leading-relaxed">
                  Discover a world of amazing products at your fingertips. From fashion and beauty to
                  electronics, perfumes, accessories, home essentials, and everyday lifestyle
                  products, SINDHORA brings everything you love together in one place.
                </p>
              </div>
            </div>

            {/* 7 Value Propositions */}
            <div className="px-6 sm:px-10 py-7 sm:py-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <h3 className="font-display text-xl sm:text-2xl font-medium text-[#141413]">
                  Why Shop with SINDHORA?
                </h3>
                <span className="text-xs font-semibold text-[#A6761E] tracking-wide">
                  SINDHORA – Shop Smart. Live Better.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  {
                    icon: <ShoppingBag className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Wide Range of Quality Products',
                    desc: 'Fashion, beauty, electronics, perfumes, accessories, and home essentials.',
                  },
                  {
                    icon: <Tag className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Affordable Prices & Exclusive Deals',
                    desc: 'Honest value and curated seasonal markdowns on every collection.',
                  },
                  {
                    icon: <Truck className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Convenient Home Delivery',
                    desc: 'Reliable nationwide dispatch right to your doorstep.',
                  },
                  {
                    icon: <ShieldCheck className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Safe & Secure Shopping Experience',
                    desc: 'Protected checkout with Cash on Delivery and verified advance payments.',
                  },
                  {
                    icon: <BadgeCheck className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Quality Products You Can Trust',
                    desc: 'Carefully inspected editions built for daily reliability and style.',
                  },
                  {
                    icon: <Smartphone className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Easy-to-Use Shopping Experience',
                    desc: 'Browse, compare, order, and install as a fast app in seconds.',
                  },
                  {
                    icon: <Gift className="w-4 h-4 text-[#A6761E]" />,
                    title: 'Exciting Offers & Discounts',
                    desc: 'Flash drops, bundle savings, and subscriber studio promos.',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#EAEAEA] bg-[#FAFAFA] p-4 flex items-start gap-3"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#FFF6E0] border border-[#E5B54F]/35 flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs sm:text-sm font-semibold text-[#141413] leading-snug">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#666666] leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                ))}

                {/* Closing Brand Promise Card */}
                <div className="rounded-xl border border-[#E5B54F]/40 bg-[#0D0D0E] text-white p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#E5B54F]">
                      Your Shopping, Your Style, Your SINDHORA!
                    </p>
                    <p className="text-xs text-[#D0CCC2] leading-relaxed">
                      Whether you&apos;re shopping for yourself, your family, or your home, SINDHORA
                      makes every purchase simple and enjoyable.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveBrand(null);
                      setActiveCategory('All');
                      setShowAllDeals(true);
                      scrollToCatalog();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold transition-colors cursor-pointer self-start"
                  >
                    <span>Explore Collection</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Dark Luxury Footer */}
      <footer className="bg-[#0D0D0E] text-[#CFCAC0] border-t border-white/10 mt-6">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-3">
            <SindhoraCrestLogo />
            <p className="text-xs text-[#9A968E] leading-relaxed max-w-xs">
              SINDHORA – Your One-Stop Online Shopping Destination. From fashion and beauty to
              electronics, perfumes, accessories, and home essentials — Shop Smart. Live Better.
            </p>
            <p className="text-[11px] font-semibold text-[#E5B54F]">
              Your Shopping, Your Style, Your SINDHORA!
            </p>
          </div>

          <div className="md:col-span-2 space-y-2 text-xs">
            <p className="font-semibold text-white">Departments</p>
            <ul className="space-y-1.5">
              {(['Electronics', 'Fashion', 'Beauty & Personal Care', 'Home & Living'] as ProductCategory[]).map(
                (cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectCategory(cat);
                        scrollToCatalog();
                      }}
                      className="hover:text-[#E5B54F] cursor-pointer text-left"
                    >
                      {cat}
                    </button>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2 text-xs">
            <p className="font-semibold text-white">Customer Care</p>
            <ul className="space-y-1.5">
              <li>
                <button
                  type="button"
                  onClick={() => handleOpenDrawer('orders')}
                  className="hover:text-[#E5B54F] cursor-pointer"
                >
                  Track Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleOpenDrawer('saved')}
                  className="hover:text-[#E5B54F] cursor-pointer"
                >
                  My Wishlist
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleOpenDrawer('reseller')}
                  className="hover:text-[#E5B54F] cursor-pointer"
                >
                  Reseller Program
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="hover:text-[#E5B54F] cursor-pointer"
                >
                  Help & Returns
                </button>
              </li>
              <li>
                <a
                  href={getWhatsAppUrl('Hello Sindhora Helpline, I need assistance.')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#4ADE80] hover:text-[#E5B54F]"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp Helpline</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${HELPLINE_DISPLAY_PHONE.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-1.5 text-[#CFCAC0] hover:text-[#E5B54F] tabular-nums"
                >
                  <Phone className="w-3.5 h-3.5 text-[#E5B54F]" />
                  <span>{HELPLINE_DISPLAY_PHONE}</span>
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setMobileAppOpen(true)}
                  className="inline-flex items-center gap-1.5 text-[#E5B54F] hover:text-white cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Install Sindhora App</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => handleSwitchApp('manage')}
                  className="hover:text-[#E5B54F] cursor-pointer text-left"
                >
                  Open Manage App
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <p className="text-xs font-semibold text-white">Exclusive Studio Offers</p>
            <p className="text-xs text-[#9A968E]">
              Subscribe for flash deals and custom print drops. Use code SINDHORA10 for 10% off.
            </p>
            {newsletterDone ? (
              <p className="text-xs text-[#E5B54F] font-medium">
                Thank you for subscribing to Sindhora.
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (newsletterEmail.includes('@')) {
                    setNewsletterDone(true);
                    setNewsletterEmail('');
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email"
                  aria-label="Email for studio offers"
                  className="flex-1 h-9 px-3 rounded-md bg-[#1C1C1F] border border-white/10 text-xs text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#E5B54F]"
                />
                <button
                  type="submit"
                  className="px-4 h-9 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Join
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="border-t border-white/10 py-4 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#8E8A82]">
          <p>© 2026 Sindhora. All rights reserved.</p>
          <p>Advance Payment · Cash on Delivery · Card Payments · 30-Day Returns</p>
        </div>
      </footer>

      {/* FAQ Accordion Under Footer */}
      <FaqAccordion deliveryConfig={deliveryConfig} currency={currency} />

      {/* Mobile Bottom Navigation Bar (Matches Phone Mockup) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#E5E5E5] h-14 px-2 grid grid-cols-5 items-center"
      >
        <button
          type="button"
          onClick={() => {
            handleSelectCategory('All');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#A6761E]"
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('categories-grid');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#555555]"
        >
          <Grid className="w-4 h-4" />
          <span>Categories</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenDrawer('saved')}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#555555]"
        >
          <div className="relative">
            <Heart className="w-4 h-4" />
            {savedIds.length > 0 && (
              <span className="absolute -top-1 -right-2 w-3.5 h-3.5 rounded-full bg-[#D93829] text-white text-[9px] flex items-center justify-center tabular-nums">
                {savedIds.length}
              </span>
            )}
          </div>
          <span>Wishlist</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenDrawer('account')}
          className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#555555]"
        >
          <User className="w-4 h-4" />
          <span>Account</span>
        </button>

        <button
          type="button"
          onClick={() => handleOpenDrawer('bag')}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#555555]"
        >
          <div className="relative">
            <ShoppingCart className="w-4 h-4" />
            {totalBagCount > 0 && (
              <span className="absolute -top-1 -right-2 w-3.5 h-3.5 rounded-full bg-[#D93829] text-white text-[9px] flex items-center justify-center tabular-nums">
                {totalBagCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </button>
      </nav>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        currency={currency}
        deliveryConfig={deliveryConfig}
        isSaved={selectedProduct ? savedIds.includes(selectedProduct.id) : false}
        isCompared={selectedProduct ? compareIds.includes(selectedProduct.id) : false}
        compareDisabled={compareIds.length >= 3}
        onClose={() => {
          setSelectedProduct(null);
          try {
            const url = new URL(window.location.href);
            if (url.searchParams.has('product')) {
              url.searchParams.delete('product');
              window.history.replaceState({}, '', `${url.pathname}${url.search}`);
            }
          } catch {
            // ignore URL errors
          }
        }}
        onToggleSave={handleToggleSave}
        onToggleCompare={handleToggleCompare}
        onAddToCart={handleAddToCart}
        onPlaceOrder={handleDirectPlaceOrder}
      />

      {/* Cart, Wishlist, Orders, Reseller & Checkout Drawer */}
      <CartDrawer
        isOpen={drawerOpen}
        initialView={drawerTab}
        currency={currency}
        resellerProfile={resellerProfile}
        paymentAccounts={paymentAccounts}
        deliveryConfig={deliveryConfig}
        cart={cart}
        products={products}
        savedIds={savedIds}
        orders={orders}
        onClose={() => setDrawerOpen(false)}
        onUpdateReseller={handleResellerChange}
        onSavePaymentAccounts={handleSavePaymentAccounts}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveCartItem}
        onAddSavedToCart={handleAddSavedToCart}
        onRemoveSaved={handleToggleSave}
        sharedRegistry={sharedRegistry}
        onSaveSharedRegistry={(ids) => {
          setSavedIds((prev) => {
            const next = Array.from(new Set([...prev, ...ids])).slice(0, 100);
            if (currentUser && cloudProfileReadyRef.current === currentUser.uid) {
              updateCloudUserPreferences(currentUser.uid, { savedIds: next }).catch((err) =>
                setFirestoreError(err instanceof Error ? err : new Error(String(err)))
              );
            }
            return next;
          });
          setSharedRegistry(null);
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch {
            // ignore history errors
          }
        }}
        onDismissSharedRegistry={() => {
          setSharedRegistry(null);
          try {
            window.history.replaceState({}, '', window.location.pathname);
          } catch {
            // ignore history errors
          }
        }}
        onOpenMobileApp={() => setMobileAppOpen(true)}
        onOpenManageApp={() => handleSwitchApp('manage')}
        user={currentUser}
        isSigningIn={isSigningIn}
        onOpenLogin={() => {
          setAuthError('');
          setLoginModalOpen(true);
        }}
        onGoogleSignIn={handleGoogleSignIn}
        onSignOut={handleSignOut}
        onPlaceOrder={handlePlaceOrder}
        onUpdateOrder={handleUpdateOrder}
      />

      {/* Floating WhatsApp Helpline Quick Button & Popover */}
      <div className="fixed bottom-18 right-4 md:bottom-6 md:right-6 z-30 flex flex-col items-end gap-2.5">
        {whatsappWidgetOpen && (
          <div
            role="dialog"
            aria-label="WhatsApp Helpline Quick Chat"
            className="w-[300px] sm:w-[320px] bg-white border border-[#EAEAEA] rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="bg-[#0D0D0E] text-white px-4 py-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#1C3D32] flex items-center justify-center text-[#4ADE80] shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-white">Sindhora WhatsApp Helpline</p>
                  <p className="text-[10px] text-[#CFCAC0] tabular-nums">
                    {HELPLINE_DISPLAY_PHONE} · {HELPLINE_HOURS}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappWidgetOpen(false)}
                aria-label="Close WhatsApp helpline"
                className="p-1 text-[#CFCAC0] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 space-y-3 bg-[#F8F8F8]">
              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: 'Order Status',
                    msg: 'Hello Sindhora Helpline, I would like an update on my order status.',
                  },
                  {
                    label: 'Advance Payment',
                    msg: 'Hello Sindhora Helpline, I want to share my Advance Payment slip/reference.',
                  },
                  {
                    label: 'Reseller Inquiry',
                    msg: 'Hello Sindhora Helpline, I need details about the Reseller Program.',
                  },
                ].map((topic) => (
                  <button
                    key={topic.label}
                    type="button"
                    onClick={() => setWhatsappMessage(topic.msg)}
                    className="px-2.5 py-1 rounded-md bg-white border border-[#E5E5E5] hover:border-[#1C3D32] text-[11px] font-medium text-[#141413] cursor-pointer transition-colors"
                  >
                    {topic.label}
                  </button>
                ))}
              </div>

              <textarea
                rows={2}
                value={whatsappMessage}
                onChange={(e) => setWhatsappMessage(e.target.value)}
                aria-label="Message for Sindhora WhatsApp Helpline"
                className="w-full p-2.5 text-xs bg-white border border-[#E5E5E5] rounded-lg text-[#141413] focus:outline-none focus:border-[#1C3D32] resize-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`tel:${HELPLINE_DISPLAY_PHONE.replace(/\s+/g, '')}`}
                  className="h-9 rounded-lg border border-[#E5E5E5] bg-white hover:bg-[#F4F4F4] text-[#141413] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 text-[#A6761E]" />
                  <span>Call Helpline</span>
                </a>
                <a
                  href={getWhatsAppUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 rounded-lg bg-[#1C3D32] hover:bg-[#142D24] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>WhatsApp Chat</span>
                </a>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setWhatsappWidgetOpen((v) => !v)}
          aria-label="Open WhatsApp Helpline"
          aria-expanded={whatsappWidgetOpen}
          className="h-11 px-4 rounded-full bg-[#1C3D32] hover:bg-[#142D24] text-white border border-[#E5B54F]/60 shadow-xl flex items-center gap-2 text-xs font-semibold transition-transform hover:scale-[1.02] cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
          <span className="hidden sm:inline">WhatsApp Helpline</span>
        </button>
      </div>

      {/* Help, Helpline & WhatsApp Support Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Sindhora Support and WhatsApp Helpline"
          onClick={() => setHelpOpen(false)}
        >
          <div
            className="bg-white border border-[#EAEAEA] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-xl font-medium text-[#141413]">
                  Sindhora Helpline & Support
                </h3>
                <p className="text-[11px] text-[#666666] mt-0.5">{HELPLINE_HOURS}</p>
              </div>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close support dialog"
                className="w-8 h-8 rounded-md border border-[#EAEAEA] flex items-center justify-center text-[#555555] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Direct WhatsApp & Helpline Card */}
            <div className="p-3.5 rounded-xl bg-[#0D0D0E] text-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#E5B54F] font-semibold">
                    Official WhatsApp & Phone Helpline
                  </p>
                  <p className="text-sm font-bold text-white tabular-nums mt-0.5">
                    {HELPLINE_DISPLAY_PHONE}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(HELPLINE_DISPLAY_PHONE).catch(() => {});
                    setCopiedHelpline(true);
                    window.setTimeout(() => setCopiedHelpline(false), 1500);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-medium text-white cursor-pointer"
                >
                  {copiedHelpline ? (
                    <>
                      <Check className="w-3 h-3 text-[#4ADE80]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={getWhatsAppUrl(whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 rounded-lg bg-[#1C3D32] hover:bg-[#142D24] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={`tel:${HELPLINE_DISPLAY_PHONE.replace(/\s+/g, '')}`}
                  className="h-9 rounded-lg bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call Helpline</span>
                </a>
              </div>
            </div>

            <div className="space-y-3 text-xs text-[#555555] leading-relaxed">
              <div className="flex items-start gap-2.5 p-3 bg-[#F8F8F8] rounded-lg">
                <PackageCheck className="w-4 h-4 text-[#A6761E] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#141413]">Delivery Charges & Dispatch</p>
                  <p>
                    {deliveryConfig.feePerOrderPkr <= 0
                      ? 'All orders ship free nationwide.'
                      : deliveryConfig.chargeType === 'threshold'
                      ? `Orders over ${formatCurrency(deliveryConfig.freeAbovePkr, currency)} ship free nationwide; orders below carry ${formatCurrency(deliveryConfig.feePerOrderPkr, currency)} delivery charges.`
                      : `Flat ${formatCurrency(deliveryConfig.feePerOrderPkr, currency)} delivery charge applies per order nationwide.`}{' '}
                    Standard dispatch arrives within 1–3 business days.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 bg-[#F8F8F8] rounded-lg">
                <RotateCcw className="w-4 h-4 text-[#A6761E] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-[#141413]">30-Day Easy Returns</p>
                  <p>
                    Unused items in original packaging can be returned within 30 days for a full
                    refund or exchange.
                  </p>
                </div>
              </div>
              <p className="pt-1">
                Direct studio email:{' '}
                <span className="font-semibold text-[#141413]">support@sindhora.com</span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="w-full h-10 bg-[#111111] text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* iOS App Store & Google Play Store / PWA Mobile App Modal */}
      <MobileAppModal
        isOpen={mobileAppOpen}
        activeApp={activeApp}
        onClose={() => setMobileAppOpen(false)}
      />

      {/* Member & Store Owner Login Modal */}
      <LoginModal
        isOpen={loginModalOpen}
        activeApp={activeApp}
        user={currentUser}
        authReady={authReady}
        isSigningIn={isSigningIn}
        authError={authError}
        onClose={() => setLoginModalOpen(false)}
        onGoogleSignIn={handleGoogleSignIn}
        onEmailSignIn={handleEmailSignIn}
        onEmailSignUp={handleEmailSignUp}
        onPasswordReset={handlePasswordReset}
        onResendVerification={handleResendVerification}
        onRefreshVerification={handleRefreshVerification}
        onLinkPassword={handleLinkPassword}
        onSignOut={handleSignOut}
        onOpenAccountTab={() => handleOpenDrawer('account')}
      />

      {/* Floating Compare Tray */}
      <CompareTray
        products={compareProducts}
        onRemove={(productId) =>
          setCompareIds((prev) => prev.filter((id) => id !== productId))
        }
        onClear={() => setCompareIds([])}
        onOpenCompare={() => setCompareModalOpen(true)}
      />

      {/* Side-by-Side Compare Modal */}
      <CompareModal
        isOpen={compareModalOpen}
        products={compareProducts}
        currency={currency}
        onClose={() => setCompareModalOpen(false)}
        onRemove={(productId) => {
          setCompareIds((prev) => {
            const next = prev.filter((id) => id !== productId);
            if (next.length === 0) setCompareModalOpen(false);
            return next;
          });
        }}
        onClearAll={() => setCompareIds([])}
        onSelectProduct={setSelectedProduct}
        onAddToCart={(productId, variantId) => handleAddToCart(productId, variantId, 1)}
        onPlaceOrder={(productId, variantId) =>
          handleDirectPlaceOrder(productId, variantId, 1)
        }
      />

      {/* Offline Connectivity, Install Prompt & Service Worker Update Indicators */}
      <OfflineIndicator />
      <PWAInstallBanner onOpenModal={() => setMobileAppOpen(true)} />
      <ServiceWorkerUpdateToast />
    </div>
  );
}
