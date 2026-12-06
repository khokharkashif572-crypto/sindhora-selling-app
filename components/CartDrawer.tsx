import { useEffect, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Gift,
  Landmark,
  Link2,
  LogIn,
  LogOut,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import {
  calculateAdvancePayment,
  calculateCodTaxPkr,
  calculateDeliveryChargePkr,
  calculateResellerTaxPkr,
  COD_GOVERNMENT_TAX_PKR,
  DEFAULT_DELIVERY_CONFIG,
  DEFAULT_PAYMENT_ACCOUNTS,
  formatCurrency,
  getActivePaymentAccount,
  getProductStockCount,
  getWhatsAppUrl,
  HELPLINE_DISPLAY_PHONE,
  isProductOutOfStock,
  PRODUCTS,
  PROMO_CODES,
  RESELLER_JOINING_FEE_PKR,
  RESELLER_SINDHORA_TAX_PKR,
  sanitizeDeliveryChargeConfig,
} from '../data/products';
import {
  AdvanceChannel,
  AdvanceMode,
  CartItem,
  Currency,
  DeliveryChargeConfig,
  OrderCustomer,
  OrderRecord,
  PaymentMethod,
  Product,
  ResellerProfile,
  StorePaymentAccount,
} from '../types/store';
import { ResilientImage } from './ResilientImage';

export type DrawerTab =
  | 'bag'
  | 'saved'
  | 'checkout'
  | 'confirmation'
  | 'orders'
  | 'reseller'
  | 'account'
  | 'orderHistory';

interface CartDrawerProps {
  isOpen: boolean;
  initialView: DrawerTab;
  currency: Currency;
  resellerProfile: ResellerProfile;
  paymentAccounts?: StorePaymentAccount[];
  deliveryConfig?: DeliveryChargeConfig;
  cart: CartItem[];
  products?: Product[];
  savedIds: string[];
  orders: OrderRecord[];
  onClose: () => void;
  onUpdateReseller: (profile: ResellerProfile) => void;
  onSavePaymentAccounts?: (accounts: StorePaymentAccount[]) => void;
  onUpdateQuantity: (productId: string, variantId: string, quantity: number) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onAddSavedToCart: (productId: string) => void;
  onRemoveSaved?: (productId: string) => void;
  sharedRegistry?: { title?: string; ids: string[] } | null;
  onSaveSharedRegistry?: (ids: string[]) => void;
  onDismissSharedRegistry?: () => void;
  onOpenMobileApp?: () => void;
  onOpenManageApp?: () => void;
  user?: FirebaseUser | null;
  isSigningIn?: boolean;
  onOpenLogin?: () => void;
  onGoogleSignIn?: () => Promise<void>;
  onSignOut?: () => Promise<void>;
  onPlaceOrder: (order: OrderRecord) => void;
  onUpdateOrder?: (orderNumber: string, patch: Partial<OrderRecord>) => void;
}

const INITIAL_CUSTOMER: OrderCustomer = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
};

export function CartDrawer({
  isOpen,
  initialView,
  currency,
  resellerProfile,
  paymentAccounts = DEFAULT_PAYMENT_ACCOUNTS,
  deliveryConfig = DEFAULT_DELIVERY_CONFIG,
  cart,
  products,
  savedIds,
  orders,
  onClose,
  onUpdateReseller,
  onSavePaymentAccounts,
  onUpdateQuantity,
  onRemoveItem,
  onAddSavedToCart,
  onRemoveSaved,
  sharedRegistry,
  onSaveSharedRegistry,
  onDismissSharedRegistry,
  onOpenMobileApp,
  onOpenManageApp,
  user,
  isSigningIn,
  onOpenLogin,
  onGoogleSignIn,
  onSignOut,
  onPlaceOrder,
  onUpdateOrder,
}: CartDrawerProps) {
  const [view, setView] = useState<DrawerTab>(initialView);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [promoError, setPromoError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() => {
    try {
      const saved = window.localStorage.getItem('sindhora_default_payment_v1');
      if (saved === 'cod' || saved === 'advance' || saved === 'card') return saved;
    } catch {
      // ignore storage read errors
    }
    return 'cod';
  });
  const [cardNetwork, setCardNetwork] = useState<'Visa' | 'Mastercard' | 'PayPak'>('Visa');
  const [advanceChannel, setAdvanceChannel] = useState<AdvanceChannel>('Bank Transfer');
  const [advanceMode, setAdvanceMode] = useState<AdvanceMode>('full');
  const [advanceReference, setAdvanceReference] = useState('');
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [customer, setCustomer] = useState<OrderCustomer>(INITIAL_CUSTOMER);
  const [formError, setFormError] = useState('');
  const [latestOrder, setLatestOrder] = useState<OrderRecord | null>(null);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [expandedOrderNum, setExpandedOrderNum] = useState<string | null>(null);
  const [editingPaymentOrderNum, setEditingPaymentOrderNum] = useState<string | null>(null);
  const [editPayMethod, setEditPayMethod] = useState<PaymentMethod>('cod');
  const [editAdvChannel, setEditAdvChannel] = useState<AdvanceChannel>('Bank Transfer');
  const [editAdvMode, setEditAdvMode] = useState<AdvanceMode>('full');
  const [editAdvRef, setEditAdvRef] = useState('');
  const [editPayError, setEditPayError] = useState('');
  const [paymentSavedOrderNum, setPaymentSavedOrderNum] = useState<string | null>(null);
  const [resellerCustomerPriceInput, setResellerCustomerPriceInput] = useState('');
  const [whiteLabelDispatch, setWhiteLabelDispatch] = useState(true);
  const [resellerSavedNote, setResellerSavedNote] = useState(false);
  const [showResellerFeeForm, setShowResellerFeeForm] = useState(false);
  const [resellerPayChannel, setResellerPayChannel] = useState<AdvanceChannel | 'Card'>(
    'Bank Transfer'
  );
  const [resellerPayRef, setResellerPayRef] = useState('');
  const [resellerBizInput, setResellerBizInput] = useState(resellerProfile.businessName);
  const [resellerPhoneInput, setResellerPhoneInput] = useState(resellerProfile.phone);
  const [resellerPayoutInput, setResellerPayoutInput] = useState(resellerProfile.payoutAccount);
  const [resellerFeeError, setResellerFeeError] = useState('');
  const [copiedResellerAcct, setCopiedResellerAcct] = useState(false);
  const [selectedAdvAcctId, setSelectedAdvAcctId] = useState<string | undefined>(undefined);
  const [selectedResellerAcctId, setSelectedResellerAcctId] = useState<string | undefined>(
    undefined
  );
  const [quickAcctTarget, setQuickAcctTarget] = useState<'checkout' | 'resellerFee' | null>(null);
  const [quickAcctMode, setQuickAcctMode] = useState<'edit' | 'add'>('edit');
  const [quickAcctBank, setQuickAcctBank] = useState('');
  const [quickAcctTitle, setQuickAcctTitle] = useState('');
  const [quickAcctNumber, setQuickAcctNumber] = useState('');
  const [quickAcctErr, setQuickAcctErr] = useState('');
  const [payoutChannel, setPayoutChannel] = useState<AdvanceChannel>('Easypaisa');
  const [payoutBankInput, setPayoutBankInput] = useState('');
  const [payoutAcctInput, setPayoutAcctInput] = useState('');
  const [showPayoutBuilder, setShowPayoutBuilder] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'active' | 'delivered'>('all');
  const [historyQuery, setHistoryQuery] = useState('');
  const [registryTitle, setRegistryTitle] = useState('');
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const catalogProducts = products ?? PRODUCTS;
  const cartHasCustomizedItems = cart.some((item) => {
    if (item.isCustomized || (item.customNote && item.customNote.trim())) return true;
    const prod = catalogProducts.find((p) => p.id === item.productId);
    return Boolean(prod?.isCustomizable);
  });

  const handleSelectPaymentMethod = (nextMethod: PaymentMethod) => {
    if (cartHasCustomizedItems && nextMethod === 'cod') {
      setPaymentMethod('advance');
      if (advanceMode === 'deposit25') {
        setAdvanceMode('deposit30');
      }
      return;
    }
    setPaymentMethod(nextMethod);
    try {
      window.localStorage.setItem('sindhora_default_payment_v1', nextMethod);
    } catch {
      // ignore storage write errors
    }
  };

  useEffect(() => {
    if (!cartHasCustomizedItems) return;
    if (paymentMethod === 'cod') {
      setPaymentMethod('advance');
    }
    if (advanceMode === 'deposit25') {
      setAdvanceMode('deposit30');
    }
  }, [cartHasCustomizedItems, paymentMethod, advanceMode]);

  const activeConfirmationOrder = latestOrder
    ? orders.find((o) => o.orderNumber === latestOrder.orderNumber) || latestOrder
    : null;

  useEffect(() => {
    if (isOpen) {
      setView(initialView);
      setResellerBizInput(resellerProfile.businessName);
      setResellerPhoneInput(resellerProfile.phone);
      setResellerPayoutInput(resellerProfile.payoutAccount);
      setResellerFeeError('');
    }
  }, [isOpen, initialView, resellerProfile.businessName, resellerProfile.phone, resellerProfile.payoutAccount]);

  useEffect(() => {
    if (user) {
      setCustomer((prev) => ({
        ...prev,
        fullName: prev.fullName || user.displayName || '',
        email: prev.email || user.email || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const detailedItems = cart
    .map((item) => {
      const product = catalogProducts.find((p) => p.id === item.productId);
      if (!product) return null;
      const variant =
        product.variants?.find((v) => v.id === item.variantId) ||
        product.variants?.[0] || {
          id: item.variantId || 'default',
          name: 'Standard Edition',
          swatchHex: '#111111',
          priceDeltaPkr: 0,
        };
      const unitPricePkr = product.pricePkr + (variant.priceDeltaPkr || 0);
      const cleanNote = item.customNote?.trim() || '';
      const isCustomized = Boolean(
        item.isCustomized || cleanNote || product.isCustomizable
      );
      return {
        ...item,
        isCustomized,
        customNote: cleanNote,
        product,
        variant,
        unitPricePkr,
        lineTotalPkr: unitPricePkr * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const hasCustomizedItems = detailedItems.some((entry) => entry.isCustomized);
  const effectiveAdvanceMode: AdvanceMode =
    hasCustomizedItems && advanceMode === 'deposit25' ? 'deposit30' : advanceMode;

  const subtotalPkr = detailedItems.reduce((sum, item) => sum + item.lineTotalPkr, 0);
  const resellerDiscountPkr = resellerProfile.enabled ? Math.round(subtotalPkr * 0.15) : 0;
  const promoDetails = appliedPromo ? PROMO_CODES[appliedPromo] : null;
  const promoDiscountPkr = promoDetails ? Math.round(subtotalPkr * promoDetails.discountRate) : 0;
  const discountPkr = resellerDiscountPkr + promoDiscountPkr;
  const discountedSubtotalPkr = Math.max(0, subtotalPkr - discountPkr);
  const activeDeliveryConfig = sanitizeDeliveryChargeConfig(deliveryConfig);
  const shippingPkr = calculateDeliveryChargePkr(discountedSubtotalPkr, activeDeliveryConfig);
  const codTaxPkr = calculateCodTaxPkr(paymentMethod, discountedSubtotalPkr, activeDeliveryConfig);
  const resellerTaxPkr = calculateResellerTaxPkr(
    resellerProfile.enabled,
    discountedSubtotalPkr,
    activeDeliveryConfig
  );
  const qualifiesFreeShipping =
    discountedSubtotalPkr === 0 ||
    activeDeliveryConfig.feePerOrderPkr <= 0 ||
    (activeDeliveryConfig.chargeType === 'threshold' &&
      discountedSubtotalPkr >= activeDeliveryConfig.freeAbovePkr);
  const totalPkr = discountedSubtotalPkr + shippingPkr + codTaxPkr + resellerTaxPkr;
  const amountToFreePkr =
    activeDeliveryConfig.chargeType === 'threshold'
      ? Math.max(0, activeDeliveryConfig.freeAbovePkr - discountedSubtotalPkr)
      : 0;
  const shippingProgress =
    activeDeliveryConfig.chargeType === 'threshold' && activeDeliveryConfig.freeAbovePkr > 0
      ? Math.min(100, Math.round((discountedSubtotalPkr / activeDeliveryConfig.freeAbovePkr) * 100))
      : 100;

  const parsedCustomerPricePkr = Number(resellerCustomerPriceInput);
  const effectiveCustomerPricePkr =
    resellerProfile.enabled && !Number.isNaN(parsedCustomerPricePkr) && parsedCustomerPricePkr > 0
      ? Math.round(parsedCustomerPricePkr)
      : subtotalPkr + shippingPkr + codTaxPkr + resellerTaxPkr;
  const resellerProfitPkr = resellerProfile.enabled
    ? Math.max(0, effectiveCustomerPricePkr - totalPkr)
    : 0;

  const savedProducts = catalogProducts.filter((p) => savedIds.includes(p.id));
  const totalCartCount = detailedItems.reduce((s, i) => s + i.quantity, 0);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    if (PROMO_CODES[code]) {
      setAppliedPromo(code);
      setPromoError('');
      setPromoInput('');
    } else {
      setPromoError('Invalid code. Try SINDHORA10 or WELCOME15.');
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (detailedItems.length === 0) {
      setFormError('Your cart is empty. Please add an item before placing an order.');
      return;
    }

    const cleanName = customer.fullName.trim();
    const cleanEmail = customer.email.trim();
    const cleanPhone = customer.phone.trim();
    const cleanAddress = customer.address.trim();
    const cleanCity = customer.city.trim();
    const cleanPostal = customer.postalCode.trim();

    if (
      !cleanName ||
      !cleanEmail ||
      !cleanPhone ||
      !cleanAddress ||
      !cleanCity ||
      !cleanPostal
    ) {
      setFormError('Please complete all delivery and contact fields.');
      return;
    }

    if (cleanEmail.length < 3 || !cleanEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }

    if (cleanPhone.length < 3) {
      setFormError('Please enter a valid phone number (at least 3 digits).');
      return;
    }

    if (cleanAddress.length < 2) {
      setFormError('Please enter a complete street address.');
      return;
    }

    if (hasCustomizedItems && paymentMethod === 'cod') {
      setFormError(
        'Customized products require at least a 30% Advance Payment (or Card). Cash on Delivery is not available.'
      );
      return;
    }

    if (paymentMethod === 'advance' && advanceReference.trim().length < 4) {
      setFormError('Please enter your Advance Payment transaction or slip reference ID.');
      return;
    }

    const advanceCalc =
      paymentMethod === 'advance'
        ? calculateAdvancePayment(totalPkr, effectiveAdvanceMode)
        : { advanceAmountPkr: 0, balanceOnDeliveryPkr: 0, percent: 0 };
    const advanceAmountPkr = advanceCalc.advanceAmountPkr;
    const balanceOnDeliveryPkr = advanceCalc.balanceOnDeliveryPkr;

    const estDate = new Date();
    estDate.setDate(estDate.getDate() + 3);
    const estimatedDelivery = estDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const existingNums = new Set(orders.map((o) => o.orderNumber));
    let nextSeq = orders.reduce((maxSeq, o) => {
      const m = /^SND-(\d+)$/.exec(o.orderNumber);
      const parsed = m ? Number(m[1]) : 0;
      return parsed > maxSeq ? parsed : maxSeq;
    }, 1040) + 1;
    while (existingNums.has(`SND-${nextSeq}`)) {
      nextSeq += 1;
    }
    const orderNum = `SND-${nextSeq}`;
    const trackingCode = `TRK-${orderNum}-842`;
    const newOrder: OrderRecord = {
      orderNumber: orderNum,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      items: detailedItems.map((entry) => ({
        productId: entry.product.id,
        name: entry.product.name,
        variantName: entry.variant.name,
        unitPricePkr: entry.unitPricePkr,
        quantity: entry.quantity,
        ...(entry.isCustomized ? { isCustomized: true } : {}),
        ...(entry.customNote ? { customNote: entry.customNote } : {}),
      })),
      subtotalPkr,
      discountPkr,
      shippingPkr,
      codTaxPkr,
      resellerTaxPkr,
      totalPkr,
      currencyAtOrder: currency,
      paymentMethod,
      advanceDetails:
        paymentMethod === 'advance'
          ? {
              channel: advanceChannel,
              mode: effectiveAdvanceMode,
              referenceId: advanceReference.trim().toUpperCase(),
              advanceAmountPkr,
              balanceOnDeliveryPkr,
            }
          : undefined,
      customer: { ...customer },
      status:
        paymentMethod === 'advance'
          ? 'Advance Verifying · Priority Dispatch'
          : 'Packed at Studio · Ready for Dispatch',
      trackingNumber: trackingCode,
      courierName: 'Sindhora Express Courier',
      estimatedDelivery,
      trackingStage: paymentMethod === 'cod' ? 1 : 2,
      resellerDetails: resellerProfile.enabled
        ? {
            businessName: resellerProfile.businessName.trim() || 'Sindhora Partner',
            customerPricePkr: effectiveCustomerPricePkr,
            wholesaleCostPkr: totalPkr,
            profitEarnedPkr: resellerProfitPkr,
            whiteLabelDispatch,
          }
        : undefined,
    };

    onPlaceOrder(newOrder);
    setLatestOrder(newOrder);
    setExpandedOrderNum(orderNum);
    setFormError('');
    setAppliedPromo(null);
    setAdvanceReference('');
    setResellerCustomerPriceInput('');
    setCustomer(INITIAL_CUSTOMER);
    setView('confirmation');
  };

  const advanceSummaryCalc = calculateAdvancePayment(totalPkr, effectiveAdvanceMode);
  const advanceDueNowPkr = advanceSummaryCalc.advanceAmountPkr;
  const advanceBalancePkr = advanceSummaryCalc.balanceOnDeliveryPkr;

  const channelAccounts = paymentAccounts.filter((a) => a.channel === advanceChannel);
  const activeAdvanceAccount = getActivePaymentAccount(
    paymentAccounts,
    advanceChannel,
    selectedAdvAcctId
  );
  const accountNumberText = activeAdvanceAccount.accountNumber;

  const openQuickAcctEditor = (
    target: 'checkout' | 'resellerFee',
    mode: 'edit' | 'add',
    acct: StorePaymentAccount
  ) => {
    setQuickAcctTarget(target);
    setQuickAcctMode(mode);
    setQuickAcctBank(mode === 'edit' ? acct.bankName || '' : '');
    setQuickAcctTitle(mode === 'edit' ? acct.accountTitle : '');
    setQuickAcctNumber(mode === 'edit' ? acct.accountNumber : '');
    setQuickAcctErr('');
  };

  const handleSaveQuickAccount = (
    channel: AdvanceChannel,
    currentAcct: StorePaymentAccount,
    setSelectedId: (id: string) => void
  ) => {
    if (!onSavePaymentAccounts) return;
    const title = quickAcctTitle.trim();
    const num = quickAcctNumber.trim();
    const bank = quickAcctBank.trim();
    if (!title) {
      setQuickAcctErr('Please enter an account title.');
      return;
    }
    if (num.length < 4) {
      setQuickAcctErr('Please enter a valid account number or IBAN.');
      return;
    }
    if (channel === 'Bank Transfer' && !bank) {
      setQuickAcctErr('Please enter the bank name.');
      return;
    }
    if (quickAcctMode === 'edit') {
      const next = paymentAccounts.map((a) =>
        a.id === currentAcct.id
          ? {
              ...a,
              accountTitle: title,
              accountNumber: num,
              ...(channel === 'Bank Transfer' ? { bankName: bank } : { bankName: undefined }),
            }
          : a
      );
      onSavePaymentAccounts(next);
      setSelectedId(currentAcct.id);
    } else {
      const newId = `${channel.toLowerCase().replace(/[^a-z]/g, '')}-${Date.now().toString().slice(-6)}`;
      const newAcct: StorePaymentAccount = {
        id: newId,
        channel,
        accountTitle: title,
        accountNumber: num,
        ...(channel === 'Bank Transfer' ? { bankName: bank } : {}),
        isDefault: true,
      };
      const next = [
        ...paymentAccounts.map((a) =>
          a.channel === channel ? { ...a, isDefault: false } : a
        ),
        newAcct,
      ];
      onSavePaymentAccounts(next);
      setSelectedId(newId);
    }
    setQuickAcctTarget(null);
    setQuickAcctErr('');
  };

  const handleCopyAccount = () => {
    navigator.clipboard?.writeText(accountNumberText).catch(() => {});
    setCopiedAccount(true);
    window.setTimeout(() => setCopiedAccount(false), 1500);
  };

  const isOrderCustomized = (order: OrderRecord) =>
    order.items.some((item) => Boolean(item.isCustomized || (item.customNote && item.customNote.trim())));

  const openOrderPaymentEditor = (order: OrderRecord) => {
    const customizedOrder = isOrderCustomized(order);
    setEditingPaymentOrderNum(order.orderNumber);
    setEditPayMethod(
      customizedOrder && order.paymentMethod === 'cod' ? 'advance' : order.paymentMethod
    );
    setEditAdvChannel(order.advanceDetails?.channel || 'Bank Transfer');
    const existingMode = order.advanceDetails?.mode;
    setEditAdvMode(
      customizedOrder
        ? existingMode === 'full'
          ? 'full'
          : 'deposit30'
        : existingMode || 'full'
    );
    setEditAdvRef(order.advanceDetails?.referenceId || '');
    setEditPayError('');
  };

  const handleSaveOrderPaymentMethod = (order: OrderRecord) => {
    if (!onUpdateOrder) return;
    const customizedOrder = isOrderCustomized(order);
    if (customizedOrder && editPayMethod === 'cod') {
      setEditPayError('Customized products require at least 30% Advance Payment or Card.');
      return;
    }
    if (editPayMethod === 'advance' && editAdvRef.trim().length < 4) {
      setEditPayError('Please enter a valid transaction or slip reference ID (min 4 chars).');
      return;
    }

    const nextCodTaxPkr =
      editPayMethod === 'cod'
        ? activeDeliveryConfig.codTaxPkr ?? COD_GOVERNMENT_TAX_PKR
        : 0;
    const existingResellerTaxPkr = order.resellerDetails ? order.resellerTaxPkr || 0 : 0;
    const baseBeforeTax = Math.max(
      0,
      order.subtotalPkr - order.discountPkr + order.shippingPkr + existingResellerTaxPkr
    );
    const nextTotalPkr = baseBeforeTax + nextCodTaxPkr;

    const resolvedEditMode: AdvanceMode =
      customizedOrder && editAdvMode === 'deposit25' ? 'deposit30' : editAdvMode;
    const advCalc =
      editPayMethod === 'advance'
        ? calculateAdvancePayment(nextTotalPkr, resolvedEditMode)
        : { advanceAmountPkr: 0, balanceOnDeliveryPkr: 0, percent: 0 };

    const patch: Partial<OrderRecord> = {
      paymentMethod: editPayMethod,
      codTaxPkr: nextCodTaxPkr,
      totalPkr: nextTotalPkr,
      advanceDetails:
        editPayMethod === 'advance'
          ? {
              channel: editAdvChannel,
              mode: resolvedEditMode,
              referenceId: editAdvRef.trim().toUpperCase(),
              advanceAmountPkr: advCalc.advanceAmountPkr,
              balanceOnDeliveryPkr: advCalc.balanceOnDeliveryPkr,
            }
          : undefined,
      status:
        editPayMethod === 'advance'
          ? 'Advance Verifying · Priority Dispatch'
          : editPayMethod === 'card'
          ? 'Card Payment Confirmed · Priority Dispatch'
          : 'Packed at Studio · Cash on Delivery',
    };

    onUpdateOrder(order.orderNumber, patch);
    if (latestOrder && latestOrder.orderNumber === order.orderNumber) {
      setLatestOrder({ ...latestOrder, ...patch });
    }
    setEditingPaymentOrderNum(null);
    setEditPayError('');
    setPaymentSavedOrderNum(order.orderNumber);
    window.setTimeout(() => setPaymentSavedOrderNum(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Sindhora Cart and Account Drawer"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[460px] h-full bg-[#F8F8F8] border-l border-[#E5E5E5] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0D0D0E] text-white flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {(view === 'checkout' || view === 'confirmation' || view === 'orderHistory') && (
              <button
                type="button"
                onClick={() => setView(view === 'orderHistory' ? 'account' : 'bag')}
                aria-label={view === 'orderHistory' ? 'Back to account' : 'Back to cart'}
                className="p-1.5 -ml-1.5 text-[#CFCAC0] hover:text-white rounded-md cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-medium text-[#EBC469]">
              {view === 'bag' && `Shopping Cart (${totalCartCount})`}
              {view === 'saved' && `Wishlist (${savedProducts.length})`}
              {view === 'checkout' && 'Checkout & Delivery'}
              {view === 'confirmation' && 'Order Confirmed'}
              {view === 'orders' && `Track Orders (${orders.length})`}
              {view === 'reseller' && 'Reseller Hub'}
              {view === 'account' && 'Sindhora Account'}
              {view === 'orderHistory' && `Order History (${orders.length})`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-9 h-9 rounded-md border border-white/15 flex items-center justify-center text-[#CFCAC0] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        {view !== 'checkout' && view !== 'confirmation' && (
          <div className="px-6 py-2.5 border-b border-[#EAEAEA] bg-white flex items-center gap-1 overflow-x-auto">
            {(
              [
                { id: 'bag', label: `Cart (${totalCartCount})` },
                { id: 'saved', label: `Wishlist (${savedProducts.length})` },
                { id: 'orders', label: `Orders (${orders.length})` },
                { id: 'reseller', label: resellerProfile.enabled ? 'Reseller · On' : 'Reseller' },
                { id: 'account', label: 'Account' },
              ] as const
            ).map((tab) => {
              const isTabActive =
                view === tab.id || (tab.id === 'account' && view === 'orderHistory');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setView(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isTabActive
                      ? 'bg-[#111111] text-white'
                      : 'text-[#666666] hover:text-[#111111] hover:bg-[#F4F4F4]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {/* CART VIEW */}
          {view === 'bag' && (
            <>
              {detailedItems.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-14 h-14 rounded-full bg-[#EFECE6] flex items-center justify-center text-[#A6761E] mb-4">
                    <ShoppingCart className="w-6 h-6" strokeWidth={1.5} />
                  </div>
                  <p className="font-display text-lg text-[#141413]">Your cart is empty</p>
                  <p className="text-sm text-[#666666] mt-1 max-w-xs">
                    Browse Today&apos;s Best Deals or explore our 8 departments to add items.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    Shop Deals
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="p-3.5 bg-white border border-[#EAEAEA] rounded-lg">
                    {activeDeliveryConfig.chargeType === 'threshold' &&
                    activeDeliveryConfig.feePerOrderPkr > 0 ? (
                      <>
                        <div className="flex items-center justify-between text-xs text-[#141413] mb-2">
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Truck className="w-3.5 h-3.5 text-[#A6761E]" />
                            {qualifiesFreeShipping
                              ? 'Free express delivery unlocked'
                              : `Add ${formatCurrency(amountToFreePkr, currency)} for free delivery`}
                          </span>
                          <span className="tabular-nums text-[#666666]">{shippingProgress}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#EFEFEF] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#E5B54F] transition-all duration-300"
                            style={{ width: `${shippingProgress}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-xs text-[#141413]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Truck className="w-3.5 h-3.5 text-[#A6761E]" />
                          {activeDeliveryConfig.feePerOrderPkr > 0
                            ? `Delivery charges: ${formatCurrency(activeDeliveryConfig.feePerOrderPkr, currency)} per order`
                            : 'Free delivery on every order'}
                        </span>
                        <span className="text-[11px] text-[#666666] shrink-0">
                          Nationwide
                        </span>
                      </div>
                    )}
                  </div>

                  <ul className="divide-y divide-[#EAEAEA] bg-white border border-[#EAEAEA] rounded-xl px-4">
                    {detailedItems.map((entry) => (
                      <li
                        key={`${entry.product.id}-${entry.variant.id}`}
                        className="py-4 flex gap-3.5"
                      >
                        <div className="w-20 h-20 rounded-lg bg-[#F7F7F7] overflow-hidden shrink-0 border border-[#EAEAEA]">
                          <ResilientImage
                            src={entry.product.image}
                            vectorType={entry.product.vectorType}
                            alt={entry.product.alt}
                            fallbackTitle={entry.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="text-sm font-semibold text-[#141413] truncate">
                                {entry.product.name}
                              </h3>
                              <p className="text-xs text-[#666666] mt-0.5 truncate">
                                {entry.variant.name}
                              </p>
                              {entry.isCustomized && (
                                <p className="text-[10px] font-semibold text-[#A6761E] mt-0.5 truncate">
                                  Customized · 30% Advance Required
                                  {entry.customNote ? ` (${entry.customNote})` : ''}
                                </p>
                              )}
                            </div>
                            <span className="text-sm font-bold text-[#141413] tabular-nums shrink-0">
                              {formatCurrency(entry.lineTotalPkr, currency)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between mt-3">
                            <div className="inline-flex items-center border border-[#E5E5E5] bg-[#F8F8F8] rounded-md h-8">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(
                                    entry.product.id,
                                    entry.variant.id,
                                    entry.quantity - 1
                                  )
                                }
                                aria-label={`Decrease quantity of ${entry.product.name}`}
                                className="w-7 h-full flex items-center justify-center text-[#555555] hover:text-[#111111] cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                {entry.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  entry.quantity >=
                                  Math.min(20, Math.max(1, getProductStockCount(entry.product)))
                                }
                                onClick={() =>
                                  onUpdateQuantity(
                                    entry.product.id,
                                    entry.variant.id,
                                    entry.quantity + 1
                                  )
                                }
                                aria-label={`Increase quantity of ${entry.product.name}`}
                                className="w-7 h-full flex items-center justify-center text-[#555555] hover:text-[#111111] disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                onRemoveItem(entry.product.id, entry.variant.id)
                              }
                              className="inline-flex items-center gap-1 text-xs text-[#666666] hover:text-[#D93829] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <form onSubmit={handleApplyPromo}>
                    <label htmlFor="promo-code" className="block text-xs font-semibold text-[#141413] mb-1.5">
                      Promo Code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="promo-code"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="SINDHORA10"
                        className="flex-1 h-10 px-3 text-sm bg-white border border-[#E5E5E5] rounded-md text-[#141413] placeholder:text-[#888888] focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="submit"
                        className="px-4 h-10 text-xs font-semibold bg-[#111111] text-white rounded-md hover:bg-[#2A2A2E] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-xs text-[#D93829] mt-1.5">{promoError}</p>
                    )}
                    {appliedPromo && promoDetails && (
                      <div className="mt-2 flex items-center justify-between text-xs text-[#1C3D32] font-semibold">
                        <span>
                          Applied: {appliedPromo} ({promoDetails.label})
                        </span>
                        <button
                          type="button"
                          onClick={() => setAppliedPromo(null)}
                          className="underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              )}
            </>
          )}

          {/* WISHLIST VIEW */}
          {view === 'saved' && (() => {
            const sharedProducts = sharedRegistry
              ? catalogProducts.filter((p) => sharedRegistry.ids.includes(p.id))
              : [];

            const shareBaseUrl =
              typeof window !== 'undefined'
                ? `${window.location.origin}${window.location.pathname}`
                : 'https://sindhora.store/';
            const shareParams = new URLSearchParams();
            if (savedIds.length > 0) {
              shareParams.set('wishlist', savedIds.join(','));
            }
            if (registryTitle.trim()) {
              shareParams.set('registry', registryTitle.trim());
            }
            const shareUrl = `${shareBaseUrl}?${shareParams.toString()}`;
            const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(
              `${
                registryTitle.trim()
                  ? `Check out my "${registryTitle.trim()}" on Sindhora:`
                  : 'Check out my Sindhora Wishlist:'
              } ${shareUrl}`
            )}`;

            const handleCopyShareLink = () => {
              navigator.clipboard?.writeText(shareUrl).catch(() => {});
              setCopiedShareLink(true);
              window.setTimeout(() => setCopiedShareLink(false), 1800);
            };

            const handleNativeShare = () => {
              if (typeof navigator !== 'undefined' && navigator.share) {
                navigator
                  .share({
                    title: registryTitle.trim() || 'My Sindhora Wishlist',
                    text: 'Explore my curated picks on Sindhora',
                    url: shareUrl,
                  })
                  .catch(() => {});
              } else {
                handleCopyShareLink();
              }
            };

            return (
              <div className="space-y-4">
                {/* Shared Gift Registry Incoming Banner */}
                {sharedProducts.length > 0 && (
                  <div className="bg-[#FFFBEB] border border-[#E5B54F]/60 rounded-xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Gift className="w-4 h-4 text-[#A6761E] shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#141413]">
                            {sharedRegistry?.title || 'Shared Sindhora Gift Registry'}
                          </p>
                          <p className="text-[11px] text-[#666666]">
                            {sharedProducts.length}{' '}
                            {sharedProducts.length === 1 ? 'curated item' : 'curated items'} shared
                            with you
                          </p>
                        </div>
                      </div>
                      {onDismissSharedRegistry && (
                        <button
                          type="button"
                          onClick={onDismissSharedRegistry}
                          aria-label="Dismiss shared registry"
                          className="text-[#666666] hover:text-[#141413] p-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <ul className="divide-y divide-[#E5B54F]/25 bg-white border border-[#EAEAEA] rounded-lg px-3">
                      {sharedProducts.map((product) => (
                        <li key={`shared-${product.id}`} className="py-2.5 flex items-center gap-3">
                          <div className="w-11 h-11 rounded bg-[#F7F7F7] overflow-hidden shrink-0 border border-[#EAEAEA]">
                            <ResilientImage
                              src={product.image}
                              vectorType={product.vectorType}
                              alt={product.alt}
                              fallbackTitle={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-[#141413] truncate">
                              {product.name}
                            </p>
                            <p className="text-[11px] text-[#666666] tabular-nums">
                              {formatCurrency(product.pricePkr, currency)}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={isProductOutOfStock(product)}
                            onClick={() => {
                              if (isProductOutOfStock(product)) return;
                              onAddSavedToCart(product.id);
                              setView('bag');
                            }}
                            className={`px-2.5 py-1.5 text-[11px] font-semibold rounded whitespace-nowrap ${
                              isProductOutOfStock(product)
                                ? 'bg-[#EAEAEA] text-[#888888] cursor-not-allowed'
                                : 'bg-[#111111] text-white hover:bg-[#2A2A2E] cursor-pointer'
                            }`}
                          >
                            {isProductOutOfStock(product) ? 'Out of Stock' : 'Add to Cart'}
                          </button>
                        </li>
                      ))}
                    </ul>

                    {onSaveSharedRegistry && (
                      <button
                        type="button"
                        onClick={() => onSaveSharedRegistry(sharedProducts.map((p) => p.id))}
                        className="w-full h-9 rounded-lg bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Save All to My Wishlist
                      </button>
                    )}
                  </div>
                )}

                {savedProducts.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="font-display text-lg text-[#141413]">Your wishlist is empty</p>
                    <p className="text-sm text-[#666666] mt-1">
                      Tap the heart icon on any product card to save items and generate a
                      shareable gift registry link.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Shareable Wishlist / Gift Registry Card */}
                    <div className="bg-[#0D0D0E] text-white rounded-xl p-4 border border-white/10 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#E5B54F] font-semibold">
                            Gift Registry & Aesthetic List
                          </p>
                          <h3 className="text-sm font-semibold text-white mt-0.5">
                            Share Your Wishlist ({savedProducts.length})
                          </h3>
                        </div>
                        <Link2 className="w-4 h-4 text-[#E5B54F] shrink-0 mt-0.5" />
                      </div>

                      <div>
                        <label htmlFor="registry-title" className="sr-only">
                          Optional Registry Title
                        </label>
                        <input
                          id="registry-title"
                          type="text"
                          value={registryTitle}
                          onChange={(e) => setRegistryTitle(e.target.value)}
                          placeholder="Optional title (e.g. Eid Gift List, Studio Picks)"
                          className="w-full h-9 px-3 rounded-md bg-[#1B1B1E] border border-white/15 text-xs text-white placeholder:text-[#8E8A82] focus:outline-none focus:border-[#E5B54F]"
                        />
                      </div>

                      <div className="flex items-center gap-2 bg-[#161618] border border-white/10 rounded-md px-2.5 py-2">
                        <span className="text-[11px] font-mono text-[#CFCAC0] truncate flex-1 select-all">
                          {shareUrl}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="h-9 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          {copiedShareLink ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        <a
                          href={whatsappShareUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 rounded-md bg-[#1C3D32] hover:bg-[#142D24] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#4ADE80]" />
                          <span>WhatsApp</span>
                        </a>

                        <button
                          type="button"
                          onClick={handleNativeShare}
                          className="h-9 rounded-md bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>

                    <ul className="divide-y divide-[#EAEAEA] bg-white border border-[#EAEAEA] rounded-xl px-4">
                      {savedProducts.map((product) => (
                        <li key={product.id} className="py-4 flex items-center gap-3.5">
                          <div className="w-16 h-16 rounded-lg bg-[#F7F7F7] overflow-hidden shrink-0 border border-[#EAEAEA]">
                            <ResilientImage
                              src={product.image}
                              vectorType={product.vectorType}
                              alt={product.alt}
                              fallbackTitle={product.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-semibold text-[#141413] truncate">
                              {product.name}
                            </h3>
                            <p className="text-xs text-[#666666] tabular-nums mt-0.5">
                              {formatCurrency(product.pricePkr, currency)} · {product.category}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={isProductOutOfStock(product)}
                              onClick={() => {
                                if (isProductOutOfStock(product)) return;
                                onAddSavedToCart(product.id);
                                setView('bag');
                              }}
                              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                                isProductOutOfStock(product)
                                  ? 'bg-[#EAEAEA] text-[#888888] cursor-not-allowed'
                                  : 'bg-[#111111] text-white hover:bg-[#2A2A2E] cursor-pointer'
                              }`}
                            >
                              {isProductOutOfStock(product) ? 'Out of Stock' : 'Add to Cart'}
                            </button>
                            {onRemoveSaved && (
                              <button
                                type="button"
                                onClick={() => onRemoveSaved(product.id)}
                                aria-label={`Remove ${product.name} from wishlist`}
                                className="w-8 h-8 rounded-md border border-[#E5E5E5] flex items-center justify-center text-[#666666] hover:text-[#D93829] hover:border-[#D93829]/40 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            );
          })()}

          {/* CHECKOUT VIEW */}
          {view === 'checkout' && (
            <form id="checkout-form" onSubmit={handleCheckoutSubmit} className="space-y-4">
              {/* Order Summary Review Card */}
              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#666666]">
                    Order Summary ({totalCartCount} {totalCartCount === 1 ? 'item' : 'items'})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setView('bag')}
                    className="text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                  >
                    Edit Cart
                  </button>
                </div>

                <ul className="divide-y divide-[#F0F0F0] max-h-44 overflow-y-auto pr-1">
                  {detailedItems.map((entry) => (
                    <li
                      key={`summary-${entry.product.id}-${entry.variant.id}`}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-md bg-[#F7F7F7] border border-[#EAEAEA] overflow-hidden shrink-0">
                          <ResilientImage
                            src={entry.product.image}
                            vectorType={entry.product.vectorType}
                            alt={entry.product.alt}
                            fallbackTitle={entry.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-[#141413] truncate">
                            {entry.product.name}
                          </p>
                          <p className="text-[11px] text-[#666666] truncate tabular-nums">
                            {entry.variant.name} × {entry.quantity}
                          </p>
                          {entry.isCustomized && (
                            <p className="text-[10px] font-semibold text-[#A6761E] truncate">
                              Customized (30% Advance)
                              {entry.customNote ? ` · ${entry.customNote}` : ''}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="font-semibold text-[#141413] tabular-nums shrink-0">
                        {formatCurrency(entry.lineTotalPkr, currency)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2.5 border-t border-[#EAEAEA] space-y-1.5 text-xs text-[#666666]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums text-[#141413] font-medium">
                      {formatCurrency(subtotalPkr, currency)}
                    </span>
                  </div>
                  {discountPkr > 0 && (
                    <div className="flex justify-between text-[#1C3D32] font-medium">
                      <span>
                        {resellerProfile.enabled && appliedPromo
                          ? `Reseller 15% + ${appliedPromo}`
                          : resellerProfile.enabled
                          ? 'Reseller Wholesale (15%)'
                          : `Discount (${appliedPromo})`}
                      </span>
                      <span className="tabular-nums">-{formatCurrency(discountPkr, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>
                      {activeDeliveryConfig.chargeType === 'per_order' && shippingPkr > 0
                        ? 'Delivery Charges (Per Order)'
                        : 'Delivery Charges'}
                    </span>
                    <span className="tabular-nums text-[#141413] font-medium">
                      {shippingPkr === 0 ? 'Free' : formatCurrency(shippingPkr, currency)}
                    </span>
                  </div>
                  {codTaxPkr > 0 && (
                    <div className="flex justify-between">
                      <span>Government Tax (COD)</span>
                      <span className="tabular-nums text-[#141413] font-medium">
                        {formatCurrency(codTaxPkr, currency)}
                      </span>
                    </div>
                  )}
                  {resellerTaxPkr > 0 && (
                    <div className="flex justify-between text-[#A6761E] font-medium">
                      <span>Sindhora Tax (Reseller Per Order)</span>
                      <span className="tabular-nums">{formatCurrency(resellerTaxPkr, currency)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-[#141413] pt-2 border-t border-[#EAEAEA]">
                    <span>{resellerProfile.enabled ? 'Wholesale Payable' : 'Total Amount'}</span>
                    <span className="tabular-nums">{formatCurrency(totalPkr, currency)}</span>
                  </div>
                  {paymentMethod === 'advance' && (
                    <div className="pt-1 flex justify-between text-[11px] font-semibold text-[#A6761E]">
                      <span>
                        {effectiveAdvanceMode === 'full'
                          ? 'Advance Due Now (100%)'
                          : effectiveAdvanceMode === 'deposit30'
                          ? 'Customized Advance (30%)'
                          : 'Advance Deposit (25%)'}
                      </span>
                      <span className="tabular-nums">
                        {formatCurrency(advanceDueNowPkr, currency)}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Reseller Dropship & Profit Margin Panel */}
              {resellerProfile.enabled && (
                <div className="bg-[#FFFBEB] border border-[#E5B54F]/50 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                      <Store className="w-4 h-4 text-[#A6761E]" />
                      <span>Reseller Dropship & Profit</span>
                    </span>
                    <span className="text-[11px] font-medium text-[#1C3D32]">
                      15% Margin Active
                    </span>
                  </div>

                  <div>
                    <label
                      htmlFor="reseller-cust-price"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Your Customer Selling Price (PKR)
                    </label>
                    <input
                      id="reseller-cust-price"
                      type="number"
                      min={totalPkr}
                      value={resellerCustomerPriceInput}
                      onChange={(e) => setResellerCustomerPriceInput(e.target.value)}
                      placeholder={`${subtotalPkr + shippingPkr + codTaxPkr + resellerTaxPkr} (Retail MRP)`}
                      className="w-full h-9 px-3 text-xs bg-white border border-[#E5B54F]/60 rounded-md focus:outline-none focus:border-[#111111] tabular-nums"
                    />
                    {resellerTaxPkr > 0 && (
                      <p className="text-[10px] text-[#666666] mt-1 tabular-nums">
                        Wholesale total includes {formatCurrency(resellerTaxPkr, currency)} Sindhora Tax
                        per reseller order.
                      </p>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#141413] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={whiteLabelDispatch}
                      onChange={(e) => setWhiteLabelDispatch(e.target.checked)}
                      className="rounded border-[#CCCCCC] accent-[#111111]"
                    />
                    <span>
                      Ship white-label under{' '}
                      <strong>{resellerProfile.businessName || 'my store name'}</strong> (no Sindhora
                      price tag)
                    </span>
                  </label>

                  <div className="pt-2 border-t border-[#E5B54F]/30 flex justify-between text-xs font-semibold">
                    <span className="text-[#555555]">Your Net Reseller Profit:</span>
                    <span className="text-[#1C3D32] tabular-nums">
                      {formatCurrency(resellerProfitPkr, currency)}
                    </span>
                  </div>
                </div>
              )}

              {!user && onOpenLogin && (
                <div className="bg-[#0D0D0E] text-white rounded-xl p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#E5B54F]">Have a Sindhora account?</p>
                    <p className="text-[11px] text-[#CFCAC0]">
                      Sign in with Google to auto-fill and save this order.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="px-3 py-1.5 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3">
                <h3 className="text-xs uppercase tracking-wider font-semibold text-[#666666]">
                  Delivery Details
                </h3>
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-medium text-[#141413] mb-1">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customer.fullName}
                    onChange={(e) => setCustomer({ ...customer, fullName: e.target.value })}
                    placeholder="Ayesha Khan"
                    className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-email" className="block text-xs font-medium text-[#141413] mb-1">
                      Email
                    </label>
                    <input
                      id="chk-email"
                      type="email"
                      required
                      value={customer.email}
                      onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                      placeholder="ayesha@domain.com"
                      className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-phone" className="block text-xs font-medium text-[#141413] mb-1">
                      Phone
                    </label>
                    <input
                      id="chk-phone"
                      type="tel"
                      required
                      value={customer.phone}
                      onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                      placeholder="+92 300 5550192"
                      className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-xs font-medium text-[#141413] mb-1">
                    Street Address
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    required
                    value={customer.address}
                    onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                    placeholder="House 14, Street 6, Gulberg III"
                    className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="chk-city" className="block text-xs font-medium text-[#141413] mb-1">
                      City
                    </label>
                    <input
                      id="chk-city"
                      type="text"
                      required
                      value={customer.city}
                      onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                      placeholder="Lahore"
                      className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-postal" className="block text-xs font-medium text-[#141413] mb-1">
                      Postal Code
                    </label>
                    <input
                      id="chk-postal"
                      type="text"
                      required
                      value={customer.postalCode}
                      onChange={(e) => setCustomer({ ...customer, postalCode: e.target.value })}
                      placeholder="54660"
                      className="w-full h-10 px-3 text-sm bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs uppercase tracking-wider font-semibold text-[#666666]">
                    Payment Method
                  </h3>
                  <span className="text-[11px] text-[#A6761E] font-medium">
                    {hasCustomizedItems ? '30% Advance Required' : 'Switch anytime before dispatch'}
                  </span>
                </div>

                {hasCustomizedItems && (
                  <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#E5B54F]/60 text-[11px] text-[#141413]">
                    <strong>Customized Product Policy:</strong> Cash on Delivery is unavailable. Pay{' '}
                    <strong>30% Advance Payment</strong> now (remaining 70% on delivery) or pay in
                    full via Advance / Card.
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={hasCustomizedItems}
                    onClick={() => handleSelectPaymentMethod('cod')}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      hasCustomizedItems
                        ? 'border-[#EAEAEA] bg-[#F5F5F5] text-[#999999] opacity-60 cursor-not-allowed'
                        : paymentMethod === 'cod'
                        ? 'border-[#111111] bg-[#FFFBEB] cursor-pointer'
                        : 'border-[#E5E5E5] bg-white text-[#666666] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141413]">
                      <Package className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                      <span className="truncate">COD</span>
                    </div>
                    <p className="text-[10px] text-[#666666] mt-1 truncate">
                      {hasCustomizedItems
                        ? '30% Adv. Req.'
                        : (activeDeliveryConfig.codTaxPkr ?? COD_GOVERNMENT_TAX_PKR) > 0
                        ? `+${formatCurrency(
                            activeDeliveryConfig.codTaxPkr ?? COD_GOVERNMENT_TAX_PKR,
                            currency
                          )} Gov. Tax`
                        : 'Pay on arrival'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectPaymentMethod('advance')}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'advance'
                        ? 'border-[#111111] bg-[#FFFBEB]'
                        : 'border-[#E5E5E5] bg-white text-[#666666]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141413]">
                      <Landmark className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                      <span className="truncate">Advance</span>
                    </div>
                    <p className="text-[10px] text-[#666666] mt-1 truncate">
                      {hasCustomizedItems ? '30% or 100%' : 'Bank / Wallet'}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectPaymentMethod('card')}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      paymentMethod === 'card'
                        ? 'border-[#111111] bg-[#FFFBEB]'
                        : 'border-[#E5E5E5] bg-white text-[#666666]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#141413]">
                      <CreditCard className="w-3.5 h-3.5 text-[#A6761E] shrink-0" />
                      <span className="truncate">Card</span>
                    </div>
                    <p className="text-[10px] text-[#666666] mt-1 truncate">Visa / Master</p>
                  </button>
                </div>

                {paymentMethod === 'cod' && (
                  <div className="text-xs text-[#555555] bg-[#F7F7F7] p-3 rounded-md space-y-1">
                    <p>
                      Amount payable on arrival:{' '}
                      <span className="font-bold text-[#141413] tabular-nums">
                        {formatCurrency(totalPkr, currency)}
                      </span>
                    </p>
                    {codTaxPkr > 0 && (
                      <p className="text-[11px] text-[#666666]">
                        Includes{' '}
                        <span className="font-semibold text-[#141413] tabular-nums">
                          {formatCurrency(codTaxPkr, currency)}
                        </span>{' '}
                        Government Tax on Cash on Delivery orders.
                      </p>
                    )}
                  </div>
                )}

                {paymentMethod === 'advance' && (
                  <div className="space-y-3 pt-1">
                    {/* Advance Mode: Full vs 30% Custom Advance (or 25% standard deposit) */}
                    <div className="grid grid-cols-2 gap-2 p-1 bg-[#F4F4F4] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setAdvanceMode('full')}
                        className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                          effectiveAdvanceMode === 'full'
                            ? 'bg-white text-[#141413] shadow-xs'
                            : 'text-[#666666] hover:text-[#141413]'
                        }`}
                      >
                        Full Advance (100%)
                      </button>
                      {hasCustomizedItems ? (
                        <button
                          type="button"
                          onClick={() => setAdvanceMode('deposit30')}
                          className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                            effectiveAdvanceMode === 'deposit30'
                              ? 'bg-white text-[#141413] shadow-xs'
                              : 'text-[#666666] hover:text-[#141413]'
                          }`}
                        >
                          30% Custom Advance
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAdvanceMode('deposit25')}
                          className={`py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                            effectiveAdvanceMode === 'deposit25'
                              ? 'bg-white text-[#141413] shadow-xs'
                              : 'text-[#666666] hover:text-[#141413]'
                          }`}
                        >
                          25% Advance Deposit
                        </button>
                      )}
                    </div>

                    {/* Transfer Channel */}
                    <div className="flex items-center gap-1.5">
                      {(['Bank Transfer', 'JazzCash', 'Easypaisa'] as AdvanceChannel[]).map(
                        (ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setAdvanceChannel(ch)}
                            className={`flex-1 py-1.5 px-2 text-[11px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              advanceChannel === ch
                                ? 'border-[#111111] bg-[#111111] text-white'
                                : 'border-[#E5E5E5] bg-white text-[#555555]'
                            }`}
                          >
                            {ch}
                          </button>
                        )
                      )}
                    </div>

                    {/* Account Details Box */}
                    <div className="p-3 bg-[#FFFBEB] border border-[#E5B54F]/40 rounded-lg text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#141413]">
                          {activeAdvanceAccount.accountTitle} (
                          {activeAdvanceAccount.bankName
                            ? `${activeAdvanceAccount.bankName} · `
                            : ''}
                          {advanceChannel})
                        </span>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {onSavePaymentAccounts && (
                            <button
                              type="button"
                              onClick={() =>
                                quickAcctTarget === 'checkout'
                                  ? setQuickAcctTarget(null)
                                  : openQuickAcctEditor('checkout', 'edit', activeAdvanceAccount)
                              }
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C3D32] hover:underline cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{quickAcctTarget === 'checkout' ? 'Close' : 'Add / Change'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={handleCopyAccount}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                          >
                            {copiedAccount ? (
                              <>
                                <Check className="w-3 h-3" />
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
                      </div>

                      {channelAccounts.length > 1 && (
                        <div className="flex flex-wrap gap-1.5">
                          {channelAccounts.map((acct) => (
                            <button
                              key={acct.id}
                              type="button"
                              onClick={() => setSelectedAdvAcctId(acct.id)}
                              className={`px-2 py-1 rounded text-[10px] font-medium border cursor-pointer ${
                                activeAdvanceAccount.id === acct.id
                                  ? 'bg-[#111111] text-[#E5B54F] border-[#111111]'
                                  : 'bg-white text-[#555555] border-[#E5E5E5]'
                              }`}
                            >
                              {acct.bankName || acct.accountTitle} · {acct.accountNumber}
                            </button>
                          ))}
                        </div>
                      )}

                      <p className="font-mono text-[11px] text-[#333333] select-all">
                        {accountNumberText}
                      </p>

                      {quickAcctTarget === 'checkout' && onSavePaymentAccounts && (
                        <div className="p-2.5 bg-white border border-[#E5B54F]/50 rounded-md space-y-2">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                openQuickAcctEditor('checkout', 'edit', activeAdvanceAccount)
                              }
                              className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                quickAcctMode === 'edit'
                                  ? 'bg-[#111111] text-[#E5B54F]'
                                  : 'bg-[#F4F4F4] text-[#555555]'
                              }`}
                            >
                              Change Current
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                openQuickAcctEditor('checkout', 'add', activeAdvanceAccount)
                              }
                              className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                quickAcctMode === 'add'
                                  ? 'bg-[#111111] text-[#E5B54F]'
                                  : 'bg-[#F4F4F4] text-[#555555]'
                              }`}
                            >
                              + Add New {advanceChannel}
                            </button>
                          </div>
                          {advanceChannel === 'Bank Transfer' && (
                            <input
                              type="text"
                              value={quickAcctBank}
                              onChange={(e) => setQuickAcctBank(e.target.value)}
                              placeholder="Bank Name (e.g. Meezan Bank)"
                              className="w-full h-8 px-2 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                            />
                          )}
                          <input
                            type="text"
                            value={quickAcctTitle}
                            onChange={(e) => setQuickAcctTitle(e.target.value)}
                            placeholder="Account Title"
                            className="w-full h-8 px-2 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                          />
                          <input
                            type="text"
                            value={quickAcctNumber}
                            onChange={(e) => setQuickAcctNumber(e.target.value)}
                            placeholder={
                              advanceChannel === 'Bank Transfer'
                                ? 'Account Number / IBAN'
                                : `${advanceChannel} Mobile Number`
                            }
                            className="w-full h-8 px-2 text-xs font-mono bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                          />
                          {quickAcctErr && (
                            <p className="text-[10px] text-[#D93829] font-medium">{quickAcctErr}</p>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveQuickAccount(
                                advanceChannel,
                                activeAdvanceAccount,
                                setSelectedAdvAcctId
                              )
                            }
                            className="w-full h-8 rounded bg-[#1C3D32] hover:bg-[#142D24] text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {quickAcctMode === 'edit' ? 'Save Account Changes' : 'Add & Select Account'}
                          </button>
                        </div>
                      )}

                      <div className="pt-1 border-t border-[#E5B54F]/30 flex justify-between text-[11px]">
                        <span className="text-[#555555]">Advance Due Now:</span>
                        <span className="font-bold text-[#141413] tabular-nums">
                          {formatCurrency(advanceDueNowPkr, currency)}
                        </span>
                      </div>
                      {advanceBalancePkr > 0 && (
                        <div className="flex justify-between text-[11px]">
                          <span className="text-[#555555]">Remaining on Delivery:</span>
                          <span className="font-semibold text-[#141413] tabular-nums">
                            {formatCurrency(advanceBalancePkr, currency)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Reference ID Input */}
                    <div>
                      <label
                        htmlFor="advance-ref"
                        className="block text-xs font-medium text-[#141413] mb-1"
                      >
                        Transaction / Slip Reference ID
                      </label>
                      <input
                        id="advance-ref"
                        type="text"
                        required={paymentMethod === 'advance'}
                        value={advanceReference}
                        onChange={(e) => setAdvanceReference(e.target.value)}
                        placeholder="e.g. TXN-884120"
                        className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'card' && (
                  <div className="space-y-2.5 p-3 bg-[#F7F7F7] rounded-lg border border-[#EAEAEA]">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#141413]">Select Card Network</span>
                      <span className="text-[#1C3D32] font-medium">Encrypted Checkout</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['Visa', 'Mastercard', 'PayPak'] as const).map((net) => (
                        <button
                          key={net}
                          type="button"
                          onClick={() => setCardNetwork(net)}
                          className={`py-1.5 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                            cardNetwork === net
                              ? 'bg-[#111111] border-[#111111] text-[#E5B54F]'
                              : 'bg-white border-[#E5E5E5] text-[#555555]'
                          }`}
                        >
                          {net}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-[#555555]">
                      {cardNetwork} checkout — total authorized:{' '}
                      <span className="font-bold text-[#141413] tabular-nums">
                        {formatCurrency(totalPkr, currency)}
                      </span>
                      . You can switch to COD or Advance before dispatch.
                    </p>
                  </div>
                )}
              </div>

              {formError && (
                <p className="text-xs text-[#D93829] font-medium">{formError}</p>
              )}
            </form>
          )}

          {/* CONFIRMATION VIEW */}
          {view === 'confirmation' && activeConfirmationOrder && (
            <div className="space-y-5">
              <div className="p-5 bg-white border border-[#EAEAEA] rounded-xl">
                <div className="flex items-center gap-2 text-[#1C3D32] mb-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="text-xs uppercase tracking-wider font-semibold">
                    Order Confirmed
                  </span>
                </div>
                <h3 className="font-display text-xl text-[#141413] tabular-nums">
                  Order #{activeConfirmationOrder.orderNumber} Confirmed — {activeConfirmationOrder.status}
                </h3>
                <p className="text-xs text-[#666666] mt-1">
                  Confirmation emailed to {activeConfirmationOrder.customer.email} on{' '}
                  {activeConfirmationOrder.createdAt}.
                </p>
              </div>

              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3 text-xs">
                <h4 className="uppercase tracking-wider font-semibold text-[#666666]">
                  Receipt Summary
                </h4>
                <ul className="divide-y divide-[#EAEAEA] border-y border-[#EAEAEA]">
                  {activeConfirmationOrder.items.map((item, idx) => (
                    <li key={`${item.productId}-${idx}`} className="py-2.5 flex justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#141413]">
                          {item.name} × {item.quantity}
                        </p>
                        <p className="text-[#666666]">{item.variantName}</p>
                        {item.isCustomized && (
                          <p className="text-[10px] font-semibold text-[#A6761E]">
                            Customized (30% Advance)
                            {item.customNote ? ` · ${item.customNote}` : ''}
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-[#141413] tabular-nums">
                        {formatCurrency(item.unitPricePkr * item.quantity, currency)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="space-y-1.5 text-[#666666]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="tabular-nums">
                      {formatCurrency(activeConfirmationOrder.subtotalPkr, currency)}
                    </span>
                  </div>
                  {activeConfirmationOrder.discountPkr > 0 && (
                    <div className="flex justify-between text-[#1C3D32]">
                      <span>Discount</span>
                      <span className="tabular-nums">
                        -{formatCurrency(activeConfirmationOrder.discountPkr, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Delivery Charges</span>
                    <span className="tabular-nums">
                      {activeConfirmationOrder.shippingPkr === 0
                        ? 'Free'
                        : formatCurrency(activeConfirmationOrder.shippingPkr, currency)}
                    </span>
                  </div>
                  {(activeConfirmationOrder.codTaxPkr || 0) > 0 && (
                    <div className="flex justify-between">
                      <span>Government Tax (COD)</span>
                      <span className="tabular-nums">
                        {formatCurrency(activeConfirmationOrder.codTaxPkr || 0, currency)}
                      </span>
                    </div>
                  )}
                  {(activeConfirmationOrder.resellerTaxPkr || 0) > 0 && (
                    <div className="flex justify-between text-[#A6761E] font-medium">
                      <span>Sindhora Tax (Reseller)</span>
                      <span className="tabular-nums">
                        {formatCurrency(activeConfirmationOrder.resellerTaxPkr || 0, currency)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-[#141413] pt-2 border-t border-[#EAEAEA]">
                    <span>
                      Total (
                      {activeConfirmationOrder.paymentMethod === 'cod'
                        ? 'Cash on Delivery'
                        : activeConfirmationOrder.paymentMethod === 'advance'
                        ? `Advance · ${activeConfirmationOrder.advanceDetails?.channel}`
                        : 'Paid by Card'}
                      )
                    </span>
                    <span className="tabular-nums">
                      {formatCurrency(activeConfirmationOrder.totalPkr, currency)}
                    </span>
                  </div>
                  {activeConfirmationOrder.advanceDetails && (
                    <div className="pt-2 space-y-1 text-[11px] text-[#1C3D32] font-medium">
                      <div className="flex justify-between">
                        <span>
                          Advance Paid (Ref: {activeConfirmationOrder.advanceDetails.referenceId})
                        </span>
                        <span className="tabular-nums">
                          {formatCurrency(
                            activeConfirmationOrder.advanceDetails.advanceAmountPkr,
                            currency
                          )}
                        </span>
                      </div>
                      {activeConfirmationOrder.advanceDetails.balanceOnDeliveryPkr > 0 && (
                        <div className="flex justify-between text-[#555555]">
                          <span>Balance Due on Delivery</span>
                          <span className="tabular-nums">
                            {formatCurrency(
                              activeConfirmationOrder.advanceDetails.balanceOnDeliveryPkr,
                              currency
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                  {activeConfirmationOrder.resellerDetails && (
                    <div className="pt-2 border-t border-[#EAEAEA] space-y-1 text-[11px]">
                      <div className="flex justify-between text-[#141413] font-semibold">
                        <span>
                          Reseller: {activeConfirmationOrder.resellerDetails.businessName}{' '}
                          {activeConfirmationOrder.resellerDetails.whiteLabelDispatch
                            ? '(White-Label)'
                            : ''}
                        </span>
                        <span className="text-[#1C3D32] tabular-nums">
                          Profit{' '}
                          {formatCurrency(
                            activeConfirmationOrder.resellerDetails.profitEarnedPkr,
                            currency
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between text-[#666666]">
                        <span>Customer Selling Total</span>
                        <span className="tabular-nums">
                          {formatCurrency(
                            activeConfirmationOrder.resellerDetails.customerPricePkr,
                            currency
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {onUpdateOrder && (activeConfirmationOrder.trackingStage ?? 1) < 3 && (
                <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#141413]">Payment Method</p>
                      <p className="text-[11px] text-[#666666]">
                        {activeConfirmationOrder.paymentMethod === 'cod'
                          ? 'Cash on Delivery'
                          : activeConfirmationOrder.paymentMethod === 'advance'
                          ? `Advance (${activeConfirmationOrder.advanceDetails?.channel})`
                          : 'Card Payment'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        editingPaymentOrderNum === activeConfirmationOrder.orderNumber
                          ? setEditingPaymentOrderNum(null)
                          : openOrderPaymentEditor(activeConfirmationOrder)
                      }
                      className="px-3 py-1.5 rounded-md border border-[#E5E5E5] hover:border-[#111111] font-semibold text-[#141413] cursor-pointer"
                    >
                      {editingPaymentOrderNum === activeConfirmationOrder.orderNumber
                        ? 'Cancel'
                        : 'Change Payment'}
                    </button>
                  </div>

                  {paymentSavedOrderNum === activeConfirmationOrder.orderNumber && (
                    <p className="text-[11px] font-semibold text-[#1C3D32]">
                      Payment method updated successfully.
                    </p>
                  )}

                  {editingPaymentOrderNum === activeConfirmationOrder.orderNumber && (() => {
                    const confCustomized = isOrderCustomized(activeConfirmationOrder);
                    const confAdvanceOptions: AdvanceMode[] = confCustomized
                      ? ['full', 'deposit30']
                      : ['full', 'deposit25'];
                    const resolvedConfEditMode: AdvanceMode =
                      confCustomized && editAdvMode === 'deposit25' ? 'deposit30' : editAdvMode;
                    return (
                    <div className="pt-2 border-t border-[#EAEAEA] space-y-2.5">
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: 'cod', label: 'COD' },
                            { id: 'advance', label: 'Advance' },
                            { id: 'card', label: 'Card' },
                          ] as const
                        ).map((opt) => {
                          const disabledOpt = confCustomized && opt.id === 'cod';
                          return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={disabledOpt}
                            onClick={() => setEditPayMethod(opt.id)}
                            className={`h-8 rounded-md text-[11px] font-semibold border ${
                              disabledOpt
                                ? 'bg-[#F5F5F5] border-[#EAEAEA] text-[#AAAAAA] cursor-not-allowed'
                                : editPayMethod === opt.id
                                ? 'bg-[#111111] border-[#111111] text-[#E5B54F] cursor-pointer'
                                : 'bg-white border-[#E5E5E5] text-[#555555] cursor-pointer'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                        })}
                      </div>

                      {confCustomized && (
                        <p className="text-[10px] font-medium text-[#A6761E]">
                          Customized items require 30% Advance Payment (or Card). COD is disabled.
                        </p>
                      )}

                      {editPayMethod === 'advance' && (
                        <div className="space-y-2 p-2.5 rounded-lg bg-[#FFFBEB] border border-[#E5B54F]/40">
                          <div className="grid grid-cols-2 gap-1.5">
                            {confAdvanceOptions.map((m) => (
                              <button
                                key={m}
                                type="button"
                                onClick={() => setEditAdvMode(m)}
                                className={`py-1 px-2 rounded text-[11px] font-semibold cursor-pointer ${
                                  resolvedConfEditMode === m
                                    ? 'bg-white text-[#141413] shadow-xs'
                                    : 'text-[#666666]'
                                }`}
                              >
                                {m === 'full'
                                  ? 'Full (100%)'
                                  : m === 'deposit30'
                                  ? '30% Custom Deposit'
                                  : '25% Deposit'}
                              </button>
                            ))}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {(['Bank Transfer', 'JazzCash', 'Easypaisa'] as AdvanceChannel[]).map(
                              (ch) => (
                                <button
                                  key={ch}
                                  type="button"
                                  onClick={() => setEditAdvChannel(ch)}
                                  className={`py-1 px-1.5 rounded text-[10px] font-medium border cursor-pointer ${
                                    editAdvChannel === ch
                                      ? 'bg-[#111111] border-[#111111] text-white'
                                      : 'bg-white border-[#E5E5E5] text-[#555555]'
                                  }`}
                                >
                                  {ch}
                                </button>
                              )
                            )}
                          </div>
                          <p className="font-mono text-[10px] text-[#333333] select-all">
                            {getActivePaymentAccount(paymentAccounts, editAdvChannel).accountNumber}{' '}
                            ({getActivePaymentAccount(paymentAccounts, editAdvChannel).accountTitle}) ·
                            Due{' '}
                            {formatCurrency(
                              calculateAdvancePayment(
                                activeConfirmationOrder.totalPkr,
                                resolvedConfEditMode
                              ).advanceAmountPkr,
                              currency
                            )}
                          </p>
                          <input
                            type="text"
                            value={editAdvRef}
                            onChange={(e) => setEditAdvRef(e.target.value)}
                            placeholder="Transaction / Slip Reference ID"
                            className="w-full h-8 px-2.5 text-xs bg-white border border-[#E5E5E5] rounded"
                          />
                        </div>
                      )}

                      {editPayError && (
                        <p className="text-[11px] text-[#D93829] font-medium">{editPayError}</p>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSaveOrderPaymentMethod(activeConfirmationOrder)}
                        className="w-full h-8 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold cursor-pointer"
                      >
                        Save Payment Method
                      </button>
                    </div>
                    );
                  })()}
                </div>
              )}

              <a
                href={getWhatsAppUrl(
                  `Hello Sindhora Helpline, I placed Order #${activeConfirmationOrder.orderNumber} (${activeConfirmationOrder.trackingNumber || ''}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 bg-[#1C3D32] hover:bg-[#142D24] text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-[#4ADE80]" />
                <span>WhatsApp Helpline ({HELPLINE_DISPLAY_PHONE})</span>
              </a>
            </div>
          )}

          {/* ORDERS / TRACK ORDER VIEW */}
          {view === 'orders' && (
            <div className="space-y-4">
              {/* Order & Tracking Lookup Input */}
              <div className="bg-white border border-[#EAEAEA] rounded-xl p-3.5 space-y-2">
                <label
                  htmlFor="order-tracking-lookup"
                  className="block text-xs font-semibold text-[#141413]"
                >
                  Track by Order # or Tracking ID
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="order-tracking-lookup"
                    type="search"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                    placeholder="e.g. SND-1041 or TRK-SND..."
                    className="w-full h-9 pl-8 pr-8 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md text-[#141413] placeholder:text-[#888888] focus:outline-none focus:border-[#111111]"
                  />
                  {trackingQuery && (
                    <button
                      type="button"
                      onClick={() => setTrackingQuery('')}
                      aria-label="Clear tracking search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#666666] hover:text-[#111111] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="py-10 text-center bg-white border border-[#EAEAEA] rounded-xl px-4">
                  <div className="w-11 h-11 rounded-full bg-[#FFF7E6] text-[#A6761E] flex items-center justify-center mx-auto mb-3">
                    <Truck className="w-5 h-5" />
                  </div>
                  <p className="font-display text-lg text-[#141413]">No active orders yet</p>
                  <p className="text-xs text-[#666666] mt-1 max-w-xs mx-auto">
                    Place an order from any product card or your cart to track live courier
                    milestones and estimated arrival here.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-4 px-4 py-2 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold rounded-md transition-colors cursor-pointer"
                  >
                    Browse Products
                  </button>
                </div>
              ) : (() => {
                const q = trackingQuery.trim().toLowerCase();
                const matchedOrders = q
                  ? orders.filter(
                      (o) =>
                        o.orderNumber.toLowerCase().includes(q) ||
                        (o.trackingNumber || '').toLowerCase().includes(q) ||
                        o.customer.fullName.toLowerCase().includes(q)
                    )
                  : orders;

                if (matchedOrders.length === 0) {
                  return (
                    <div className="py-10 text-center bg-white border border-[#EAEAEA] rounded-xl px-4">
                      <p className="text-sm font-semibold text-[#141413]">
                        No order matched &ldquo;{trackingQuery}&rdquo;
                      </p>
                      <p className="text-xs text-[#666666] mt-1">
                        Verify your Sindhora order number (e.g. SND-1041) and try again.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTrackingQuery('')}
                        className="mt-3 text-xs font-semibold text-[#A6761E] hover:underline cursor-pointer"
                      >
                        Show All Orders
                      </button>
                    </div>
                  );
                }

                const stages = ['Confirmed', 'Packed', 'In Transit', 'Delivered'];

                return (
                  <div className="space-y-3.5">
                    {matchedOrders.map((order, idx) => {
                      const activeStage = order.trackingStage ?? 1;
                      const isExpanded =
                        expandedOrderNum === order.orderNumber ||
                        (expandedOrderNum === null && idx === 0);

                      return (
                        <div
                          key={order.orderNumber}
                          className="bg-white border border-[#EAEAEA] rounded-xl overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderNum(isExpanded ? '' : order.orderNumber)
                            }
                            className="w-full p-4 text-left space-y-2 hover:bg-[#FAFAFA] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#141413] tabular-nums">
                                #{order.orderNumber}
                              </span>
                              <span className="text-[#1C3D32] font-semibold">
                                {order.status}
                              </span>
                            </div>
                            <p className="text-xs text-[#666666]">
                              {order.createdAt} ·{' '}
                              {order.items.reduce((s, i) => s + i.quantity, 0)} items ·{' '}
                              {order.paymentMethod === 'cod'
                                ? 'Cash on Delivery'
                                : order.paymentMethod === 'advance'
                                ? `Advance (${order.advanceDetails?.channel})`
                                : 'Card'}
                            </p>
                            <div className="pt-2 border-t border-[#F0F0F0] flex items-center justify-between text-xs">
                              <span className="text-[#666666] truncate pr-4">
                                {order.customer.city}, {order.customer.postalCode}
                              </span>
                              <span className="font-bold text-[#141413] tabular-nums">
                                {formatCurrency(order.totalPkr, currency)}
                              </span>
                            </div>
                          </button>

                          {onUpdateOrder && activeStage < 3 && !isExpanded && (
                            <div className="px-4 py-2 border-t border-[#F0F0F0] bg-[#FAFAFA] flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-[#666666]">
                                Payment:{' '}
                                <strong className="text-[#141413]">
                                  {order.paymentMethod === 'cod'
                                    ? 'COD'
                                    : order.paymentMethod === 'advance'
                                    ? 'Advance'
                                    : 'Card'}
                                </strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandedOrderNum(order.orderNumber);
                                  openOrderPaymentEditor(order);
                                }}
                                className="inline-flex items-center gap-1 font-semibold text-[#A6761E] hover:underline cursor-pointer"
                              >
                                <CreditCard className="w-3 h-3" />
                                <span>Change Payment</span>
                              </button>
                            </div>
                          )}

                          {isExpanded && (
                            <div className="px-4 pb-4 pt-3 border-t border-[#EAEAEA] bg-[#FAFAFA] space-y-4">
                              {/* 4-Step Shipment Progress Bar */}
                              <div className="space-y-2">
                                <div className="flex items-center justify-between text-[11px] text-[#555555]">
                                  <span className="font-semibold text-[#141413]">
                                    {order.courierName || 'Sindhora Express Courier'}
                                  </span>
                                  <span className="font-mono text-[#666666]">
                                    {order.trackingNumber || `TRK-${order.orderNumber}`}
                                  </span>
                                </div>

                                <div className="grid grid-cols-4 gap-1.5 pt-1">
                                  {stages.map((label, stepIdx) => {
                                    const completed = stepIdx <= activeStage;
                                    return (
                                      <div key={label} className="space-y-1.5">
                                        <div
                                          className={`h-1.5 rounded-full ${
                                            completed ? 'bg-[#E5B54F]' : 'bg-[#E5E5E5]'
                                          }`}
                                        />
                                        <p
                                          className={`text-[10px] leading-tight ${
                                            completed
                                              ? 'font-semibold text-[#141413]'
                                              : 'text-[#888888]'
                                          }`}
                                        >
                                          {label}
                                        </p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Delivery Estimate & Items */}
                              <div className="text-[11px] text-[#555555] space-y-1.5 pt-2 border-t border-[#EAEAEA]">
                                <div className="flex justify-between">
                                  <span>Estimated Arrival</span>
                                  <span className="font-semibold text-[#141413] tabular-nums">
                                    {order.estimatedDelivery || '2–3 Business Days'}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Recipient</span>
                                  <span className="text-[#141413] font-medium">
                                    {order.customer.fullName}
                                  </span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="shrink-0">Destination</span>
                                  <span className="text-right text-[#141413]">
                                    {order.customer.address}, {order.customer.city}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Delivery Charges</span>
                                  <span className="text-[#141413] font-medium tabular-nums">
                                    {order.shippingPkr === 0
                                      ? 'Free'
                                      : formatCurrency(order.shippingPkr, currency)}
                                  </span>
                                </div>
                                {(order.codTaxPkr || 0) > 0 && (
                                  <div className="flex justify-between">
                                    <span>Government Tax (COD)</span>
                                    <span className="text-[#141413] font-medium tabular-nums">
                                      {formatCurrency(order.codTaxPkr || 0, currency)}
                                    </span>
                                  </div>
                                )}
                                {(order.resellerTaxPkr || 0) > 0 && (
                                  <div className="flex justify-between">
                                    <span>Sindhora Tax (Reseller)</span>
                                    <span className="text-[#A6761E] font-medium tabular-nums">
                                      {formatCurrency(order.resellerTaxPkr || 0, currency)}
                                    </span>
                                  </div>
                                )}
                                <div className="flex justify-between">
                                  <span>Order Total</span>
                                  <span className="text-[#141413] font-bold tabular-nums">
                                    {formatCurrency(order.totalPkr, currency)}
                                  </span>
                                </div>
                                {order.advanceDetails && (
                                  <div className="flex justify-between text-[#1C3D32] font-medium">
                                    <span>Advance Ref: {order.advanceDetails.referenceId}</span>
                                    <span className="tabular-nums">
                                      Paid{' '}
                                      {formatCurrency(
                                        order.advanceDetails.advanceAmountPkr,
                                        currency
                                      )}
                                    </span>
                                  </div>
                                )}
                                {onUpdateOrder && activeStage < 3 && (
                                  <div className="pt-2 border-t border-[#EAEAEA] space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[#666666]">
                                        Payment:{' '}
                                        <strong className="text-[#141413]">
                                          {order.paymentMethod === 'cod'
                                            ? 'Cash on Delivery'
                                            : order.paymentMethod === 'advance'
                                            ? `Advance (${order.advanceDetails?.channel})`
                                            : 'Card'}
                                        </strong>
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          editingPaymentOrderNum === order.orderNumber
                                            ? setEditingPaymentOrderNum(null)
                                            : openOrderPaymentEditor(order)
                                        }
                                        className="font-semibold text-[#A6761E] hover:underline cursor-pointer"
                                      >
                                        {editingPaymentOrderNum === order.orderNumber
                                          ? 'Cancel'
                                          : 'Change Payment Method'}
                                      </button>
                                    </div>

                                    {paymentSavedOrderNum === order.orderNumber && (
                                      <p className="text-[11px] font-semibold text-[#1C3D32]">
                                        Payment method updated.
                                      </p>
                                    )}

                                    {editingPaymentOrderNum === order.orderNumber && (() => {
                                      const trackCustomized = isOrderCustomized(order);
                                      const trackAdvOptions: AdvanceMode[] = trackCustomized
                                        ? ['full', 'deposit30']
                                        : ['full', 'deposit25'];
                                      const resolvedTrackMode: AdvanceMode =
                                        trackCustomized && editAdvMode === 'deposit25'
                                          ? 'deposit30'
                                          : editAdvMode;
                                      return (
                                      <div className="p-2.5 rounded-lg bg-white border border-[#E5E5E5] space-y-2">
                                        <div className="grid grid-cols-3 gap-1.5">
                                          {(
                                            [
                                              { id: 'cod', label: 'COD' },
                                              { id: 'advance', label: 'Advance' },
                                              { id: 'card', label: 'Card' },
                                            ] as const
                                          ).map((opt) => {
                                            const disabledOpt = trackCustomized && opt.id === 'cod';
                                            return (
                                            <button
                                              key={opt.id}
                                              type="button"
                                              disabled={disabledOpt}
                                              onClick={() => setEditPayMethod(opt.id)}
                                              className={`h-8 rounded-md text-[11px] font-semibold border ${
                                                disabledOpt
                                                  ? 'bg-[#F5F5F5] border-[#EAEAEA] text-[#AAAAAA] cursor-not-allowed'
                                                  : editPayMethod === opt.id
                                                  ? 'bg-[#111111] border-[#111111] text-[#E5B54F] cursor-pointer'
                                                  : 'bg-white border-[#E5E5E5] text-[#555555] cursor-pointer'
                                              }`}
                                            >
                                              {opt.label}
                                            </button>
                                          );
                                          })}
                                        </div>
                                        {trackCustomized && (
                                          <p className="text-[10px] font-medium text-[#A6761E]">
                                            Customized order requires 30% Advance Payment (or Card).
                                          </p>
                                        )}
                                        {editPayMethod === 'cod' &&
                                          (activeDeliveryConfig.codTaxPkr ?? COD_GOVERNMENT_TAX_PKR) > 0 && (
                                            <p className="text-[10px] text-[#666666]">
                                              Cash on Delivery includes{' '}
                                              {formatCurrency(
                                                activeDeliveryConfig.codTaxPkr ??
                                                  COD_GOVERNMENT_TAX_PKR,
                                                currency
                                              )}{' '}
                                              Government Tax.
                                            </p>
                                          )}

                                        {editPayMethod === 'advance' && (
                                          <div className="space-y-2 p-2 rounded-md bg-[#FFFBEB] border border-[#E5B54F]/40">
                                            <div className="grid grid-cols-2 gap-1.5">
                                              {trackAdvOptions.map((m) => (
                                                <button
                                                  key={m}
                                                  type="button"
                                                  onClick={() => setEditAdvMode(m)}
                                                  className={`py-1 px-2 rounded text-[10px] font-semibold cursor-pointer ${
                                                    resolvedTrackMode === m
                                                      ? 'bg-white text-[#141413] shadow-xs'
                                                      : 'text-[#666666]'
                                                  }`}
                                                >
                                                  {m === 'full'
                                                    ? 'Full (100%)'
                                                    : m === 'deposit30'
                                                    ? '30% Custom Deposit'
                                                    : '25% Deposit'}
                                                </button>
                                              ))}
                                            </div>
                                            <div className="grid grid-cols-3 gap-1">
                                              {(
                                                ['Bank Transfer', 'JazzCash', 'Easypaisa'] as AdvanceChannel[]
                                              ).map((ch) => (
                                                <button
                                                  key={ch}
                                                  type="button"
                                                  onClick={() => setEditAdvChannel(ch)}
                                                  className={`py-1 px-1 rounded text-[10px] font-medium border cursor-pointer ${
                                                    editAdvChannel === ch
                                                      ? 'bg-[#111111] border-[#111111] text-white'
                                                      : 'bg-white border-[#E5E5E5] text-[#555555]'
                                                  }`}
                                                >
                                                  {ch}
                                                </button>
                                              ))}
                                            </div>
                                            <p className="font-mono text-[10px] text-[#333333] select-all">
                                              {
                                                getActivePaymentAccount(
                                                  paymentAccounts,
                                                  editAdvChannel
                                                ).accountNumber
                                              }{' '}
                                              (
                                              {
                                                getActivePaymentAccount(
                                                  paymentAccounts,
                                                  editAdvChannel
                                                ).accountTitle
                                              }
                                              ) · Due{' '}
                                              {formatCurrency(
                                                calculateAdvancePayment(
                                                  order.totalPkr,
                                                  resolvedTrackMode
                                                ).advanceAmountPkr,
                                                currency
                                              )}
                                            </p>
                                            <input
                                              type="text"
                                              value={editAdvRef}
                                              onChange={(e) => setEditAdvRef(e.target.value)}
                                              placeholder="Transaction / Slip Reference ID"
                                              className="w-full h-8 px-2 text-xs bg-white border border-[#E5E5E5] rounded"
                                            />
                                          </div>
                                        )}

                                        {editPayError && (
                                          <p className="text-[11px] text-[#D93829] font-medium">
                                            {editPayError}
                                          </p>
                                        )}

                                        <button
                                          type="button"
                                          onClick={() => handleSaveOrderPaymentMethod(order)}
                                          className="w-full h-8 rounded-md bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-[11px] font-semibold cursor-pointer"
                                        >
                                          Save Payment Method
                                        </button>
                                      </div>
                                      );
                                    })()}
                                  </div>
                                )}

                                <div className="pt-2 border-t border-[#EAEAEA] flex items-center justify-between gap-2">
                                  <span className="text-[#666666]">Need delivery assistance?</span>
                                  <a
                                    href={getWhatsAppUrl(
                                      `Hello Sindhora Helpline, please help with Order #${order.orderNumber} (${order.trackingNumber || ''}).`
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-semibold text-[#1C3D32] hover:underline"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span>WhatsApp Helpline</span>
                                  </a>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* RESELLER HUB VIEW */}
          {view === 'reseller' && (() => {
            const resellerOrders = orders.filter((o) => Boolean(o.resellerDetails));
            const totalResellerProfitPkr = resellerOrders.reduce(
              (sum, o) => sum + (o.resellerDetails?.profitEarnedPkr || 0),
              0
            );

            const activeResellerFeeAccount =
              resellerPayChannel === 'Card'
                ? null
                : getActivePaymentAccount(
                    paymentAccounts,
                    resellerPayChannel,
                    selectedResellerAcctId
                  );
            const resellerChannelAccounts =
              resellerPayChannel === 'Card'
                ? []
                : paymentAccounts.filter((a) => a.channel === resellerPayChannel);
            const resellerAcctText = activeResellerFeeAccount?.accountNumber || '0300-8451920';

            const handleCopyResellerAcct = () => {
              navigator.clipboard?.writeText(resellerAcctText).catch(() => {});
              setCopiedResellerAcct(true);
              window.setTimeout(() => setCopiedResellerAcct(false), 1500);
            };

            const handlePayResellerJoiningFee = (e: React.FormEvent) => {
              e.preventDefault();
              const trimmedRef = resellerPayRef.trim().toUpperCase();
              if (resellerPayChannel !== 'Card' && trimmedRef.length < 4) {
                setResellerFeeError(
                  'Please enter your PKR 500 transaction or slip reference ID (min 4 chars).'
                );
                return;
              }
              const finalRef =
                resellerPayChannel === 'Card'
                  ? trimmedRef.length >= 4
                    ? trimmedRef
                    : `CARD-${Date.now().toString().slice(-6)}`
                  : trimmedRef;
              const joinedAt = new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              onUpdateReseller({
                ...resellerProfile,
                businessName: resellerBizInput.trim() || resellerProfile.businessName,
                phone: resellerPhoneInput.trim() || resellerProfile.phone,
                payoutAccount: resellerPayoutInput.trim() || resellerProfile.payoutAccount,
                enabled: true,
                joiningFeePaid: true,
                joiningFeeAmountPkr: RESELLER_JOINING_FEE_PKR,
                joiningPaymentChannel: resellerPayChannel,
                joiningPaymentRef: finalRef,
                joinedAt,
              });
              setShowResellerFeeForm(false);
              setResellerFeeError('');
              setResellerPayRef('');
            };

            return (
              <div className="space-y-4">
                {/* Toggle / Join Reseller Mode */}
                <div className="p-4 bg-[#0D0D0E] text-white rounded-xl border border-white/10 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-[#E5B54F] font-semibold">
                        Sindhora Partner Program
                      </p>
                      <h3 className="font-display text-lg text-white mt-0.5">
                        Reseller & Dropship Mode
                      </h3>
                      <p className="text-xs text-[#CFCAC0] mt-1">
                        Unlock 15% flat wholesale pricing, set custom customer selling prices, and
                        ship white-label parcels directly to buyers.
                      </p>
                    </div>
                  </div>

                  {resellerProfile.joiningFeePaid ? (
                    <div className="p-2.5 rounded-lg bg-[#1C3D32]/50 border border-[#4ADE80]/30 flex items-center justify-between gap-2 text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#4ADE80]">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          Verified Partner · {formatCurrency(resellerProfile.joiningFeeAmountPkr || RESELLER_JOINING_FEE_PKR, currency)} Fee Paid
                        </span>
                      </span>
                      <span className="text-[#CFCAC0] truncate">
                        {resellerProfile.joiningPaymentChannel}
                        {resellerProfile.joiningPaymentRef
                          ? ` · ${resellerProfile.joiningPaymentRef}`
                          : ''}
                      </span>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-lg bg-white/5 border border-[#E5B54F]/30 flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#CFCAC0]">One-Time Reseller Joining Fee</span>
                      <span className="font-bold text-[#E5B54F] tabular-nums">
                        {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)}
                      </span>
                    </div>
                  )}

                  <div className="p-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#CFCAC0]">Reseller Sindhora Tax (Per Order)</span>
                    <span className="font-semibold text-[#E5B54F] tabular-nums">
                      {(activeDeliveryConfig.resellerTaxPkr ?? RESELLER_SINDHORA_TAX_PKR) <= 0
                        ? 'PKR 0'
                        : formatCurrency(
                            activeDeliveryConfig.resellerTaxPkr ?? RESELLER_SINDHORA_TAX_PKR,
                            currency
                          )}
                    </span>
                  </div>

                  {resellerProfile.joiningFeePaid ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateReseller({
                          ...resellerProfile,
                          enabled: !resellerProfile.enabled,
                        })
                      }
                      className={`w-full h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        resellerProfile.enabled
                          ? 'bg-[#1C3D32] text-white hover:bg-[#142D24]'
                          : 'bg-[#E5B54F] text-[#111111] hover:bg-[#D4A13E]'
                      }`}
                    >
                      {resellerProfile.enabled
                        ? 'Reseller Mode Active (15% Off) — Turn Off'
                        : 'Activate Reseller Mode (15% Wholesale Discount)'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowResellerFeeForm((prev) => !prev);
                        setResellerFeeError('');
                      }}
                      className="w-full h-10 rounded-lg text-xs font-semibold transition-colors cursor-pointer bg-[#E5B54F] text-[#111111] hover:bg-[#D4A13E]"
                    >
                      {showResellerFeeForm
                        ? 'Close Joining Fee Checkout'
                        : `Pay ${formatCurrency(RESELLER_JOINING_FEE_PKR, currency)} Joining Fee & Activate`}
                    </button>
                  )}
                </div>

                {/* PKR 500 Reseller Joining Fee Checkout */}
                {!resellerProfile.joiningFeePaid && showResellerFeeForm && (
                  <form
                    onSubmit={handlePayResellerJoiningFee}
                    className="bg-white border border-[#E5B54F] rounded-xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs uppercase tracking-wider font-semibold text-[#141413]">
                        Reseller Joining Fee Payment
                      </h4>
                      <span className="text-xs font-bold text-[#1C3D32] tabular-nums">
                        {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#666666]">
                      A one-time {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)} registration
                      fee unlocks lifetime 15% wholesale pricing and white-label dropshipping.
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {(
                        ['Bank Transfer', 'JazzCash', 'Easypaisa', 'Card'] as Array<
                          AdvanceChannel | 'Card'
                        >
                      ).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => {
                            setResellerPayChannel(ch);
                            setResellerFeeError('');
                          }}
                          className={`py-1.5 px-2 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${
                            resellerPayChannel === ch
                              ? 'border-[#111111] bg-[#111111] text-[#E5B54F]'
                              : 'border-[#E5E5E5] bg-[#F8F8F8] text-[#555555] hover:text-[#141413]'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>

                    {resellerPayChannel !== 'Card' && activeResellerFeeAccount ? (
                      <>
                        <div className="p-3 bg-[#FFFBEB] border border-[#E5B54F]/40 rounded-lg text-xs space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-[#141413]">
                              {activeResellerFeeAccount.accountTitle} (
                              {activeResellerFeeAccount.bankName
                                ? `${activeResellerFeeAccount.bankName} · `
                                : ''}
                              {resellerPayChannel})
                            </span>
                            <div className="flex items-center gap-2.5 shrink-0">
                              {onSavePaymentAccounts && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    quickAcctTarget === 'resellerFee'
                                      ? setQuickAcctTarget(null)
                                      : openQuickAcctEditor(
                                          'resellerFee',
                                          'edit',
                                          activeResellerFeeAccount
                                        )
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1C3D32] hover:underline cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>
                                    {quickAcctTarget === 'resellerFee' ? 'Close' : 'Add / Change'}
                                  </span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={handleCopyResellerAcct}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                              >
                                {copiedResellerAcct ? (
                                  <>
                                    <Check className="w-3 h-3" />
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
                          </div>

                          {resellerChannelAccounts.length > 1 && (
                            <div className="flex flex-wrap gap-1.5">
                              {resellerChannelAccounts.map((acct) => (
                                <button
                                  key={acct.id}
                                  type="button"
                                  onClick={() => setSelectedResellerAcctId(acct.id)}
                                  className={`px-2 py-1 rounded text-[10px] font-medium border cursor-pointer ${
                                    activeResellerFeeAccount.id === acct.id
                                      ? 'bg-[#111111] text-[#E5B54F] border-[#111111]'
                                      : 'bg-white text-[#555555] border-[#E5E5E5]'
                                  }`}
                                >
                                  {acct.bankName || acct.accountTitle} · {acct.accountNumber}
                                </button>
                              ))}
                            </div>
                          )}

                          <p className="font-mono text-[11px] text-[#333333] select-all">
                            {resellerAcctText}
                          </p>

                          {quickAcctTarget === 'resellerFee' && onSavePaymentAccounts && (
                            <div className="p-2.5 bg-white border border-[#E5B54F]/50 rounded-md space-y-2">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    openQuickAcctEditor(
                                      'resellerFee',
                                      'edit',
                                      activeResellerFeeAccount
                                    )
                                  }
                                  className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                    quickAcctMode === 'edit'
                                      ? 'bg-[#111111] text-[#E5B54F]'
                                      : 'bg-[#F4F4F4] text-[#555555]'
                                  }`}
                                >
                                  Change Current
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    openQuickAcctEditor(
                                      'resellerFee',
                                      'add',
                                      activeResellerFeeAccount
                                    )
                                  }
                                  className={`flex-1 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                    quickAcctMode === 'add'
                                      ? 'bg-[#111111] text-[#E5B54F]'
                                      : 'bg-[#F4F4F4] text-[#555555]'
                                  }`}
                                >
                                  + Add New {resellerPayChannel}
                                </button>
                              </div>
                              {resellerPayChannel === 'Bank Transfer' && (
                                <input
                                  type="text"
                                  value={quickAcctBank}
                                  onChange={(e) => setQuickAcctBank(e.target.value)}
                                  placeholder="Bank Name (e.g. Meezan Bank)"
                                  className="w-full h-8 px-2 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                                />
                              )}
                              <input
                                type="text"
                                value={quickAcctTitle}
                                onChange={(e) => setQuickAcctTitle(e.target.value)}
                                placeholder="Account Title"
                                className="w-full h-8 px-2 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                              />
                              <input
                                type="text"
                                value={quickAcctNumber}
                                onChange={(e) => setQuickAcctNumber(e.target.value)}
                                placeholder={
                                  resellerPayChannel === 'Bank Transfer'
                                    ? 'Account Number / IBAN'
                                    : `${resellerPayChannel} Mobile Number`
                                }
                                className="w-full h-8 px-2 text-xs font-mono bg-[#F8F8F8] border border-[#E5E5E5] rounded"
                              />
                              {quickAcctErr && (
                                <p className="text-[10px] text-[#D93829] font-medium">
                                  {quickAcctErr}
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  handleSaveQuickAccount(
                                    resellerPayChannel,
                                    activeResellerFeeAccount,
                                    setSelectedResellerAcctId
                                  )
                                }
                                className="w-full h-8 rounded bg-[#1C3D32] hover:bg-[#142D24] text-white text-[11px] font-semibold cursor-pointer"
                              >
                                {quickAcctMode === 'edit'
                                  ? 'Save Account Changes'
                                  : 'Add & Select Account'}
                              </button>
                            </div>
                          )}

                          <div className="pt-1 border-t border-[#E5B54F]/30 flex justify-between text-[11px]">
                            <span className="text-[#555555]">Joining Fee Due:</span>
                            <span className="font-bold text-[#141413] tabular-nums">
                              {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="reseller-fee-ref"
                            className="block text-xs font-medium text-[#141413] mb-1"
                          >
                            Transaction / Slip Reference ID
                          </label>
                          <input
                            id="reseller-fee-ref"
                            type="text"
                            value={resellerPayRef}
                            onChange={(e) => {
                              setResellerPayRef(e.target.value);
                              setResellerFeeError('');
                            }}
                            placeholder="e.g. TXN-500914"
                            className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                          />
                        </div>
                      </>
                    ) : (
                      <div className="p-3 bg-[#F8F8F8] border border-[#E5E5E5] rounded-lg space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
                            <CreditCard className="w-3.5 h-3.5 text-[#A6761E]" />
                            <span>Debit / Credit Card (Visa · Master · PayPak)</span>
                          </span>
                          <span className="font-bold text-[#1C3D32] tabular-nums">
                            {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={resellerPayRef}
                          onChange={(e) => setResellerPayRef(e.target.value)}
                          placeholder="Optional Card Last 4 / Auth Ref (auto-issued if blank)"
                          className="w-full h-9 px-3 text-xs bg-white border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={resellerBizInput}
                        onChange={(e) => setResellerBizInput(e.target.value)}
                        placeholder="Store / Brand Name (optional)"
                        className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                      />
                      <input
                        type="tel"
                        value={resellerPhoneInput}
                        onChange={(e) => setResellerPhoneInput(e.target.value)}
                        placeholder="Business WhatsApp (optional)"
                        className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                      />
                    </div>
                    <input
                      type="text"
                      value={resellerPayoutInput}
                      onChange={(e) => setResellerPayoutInput(e.target.value)}
                      placeholder="Profit Payout Wallet / IBAN (optional)"
                      className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />

                    {resellerFeeError && (
                      <p className="text-[11px] font-medium text-[#D93829]">{resellerFeeError}</p>
                    )}

                    <button
                      type="submit"
                      className="w-full h-10 rounded-lg bg-[#1C3D32] hover:bg-[#142D24] text-white text-xs font-semibold cursor-pointer"
                    >
                      Pay {formatCurrency(RESELLER_JOINING_FEE_PKR, currency)} & Activate Partner
                      Account
                    </button>
                  </form>
                )}

                {/* Earnings KPI Strip */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 bg-white border border-[#EAEAEA] rounded-xl">
                    <p className="text-[11px] text-[#666666]">Reseller Orders</p>
                    <p className="text-lg font-bold text-[#141413] tabular-nums mt-0.5">
                      {resellerOrders.length}
                    </p>
                  </div>
                  <div className="p-3.5 bg-white border border-[#EAEAEA] rounded-xl">
                    <p className="text-[11px] text-[#666666]">Total Profit Earned</p>
                    <p className="text-lg font-bold text-[#1C3D32] tabular-nums mt-0.5">
                      {formatCurrency(totalResellerProfitPkr, currency)}
                    </p>
                  </div>
                </div>

                {/* Reseller Business Profile Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setResellerSavedNote(true);
                    window.setTimeout(() => setResellerSavedNote(false), 1800);
                  }}
                  className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3"
                >
                  <h4 className="text-xs uppercase tracking-wider font-semibold text-[#666666]">
                    Reseller Store & Payout Details
                  </h4>

                  <div>
                    <label
                      htmlFor="reseller-biz-name"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Your Brand / Store Name (Printed on Label)
                    </label>
                    <input
                      id="reseller-biz-name"
                      type="text"
                      value={resellerProfile.businessName}
                      onChange={(e) =>
                        onUpdateReseller({ ...resellerProfile, businessName: e.target.value })
                      }
                      placeholder="e.g. Noor Lifestyle Boutique"
                      className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reseller-phone"
                      className="block text-xs font-medium text-[#141413] mb-1"
                    >
                      Business WhatsApp / Phone
                    </label>
                    <input
                      id="reseller-phone"
                      type="tel"
                      value={resellerProfile.phone}
                      onChange={(e) =>
                        onUpdateReseller({ ...resellerProfile, phone: e.target.value })
                      }
                      placeholder="+92 321 5550148"
                      className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="reseller-payout"
                        className="block text-xs font-medium text-[#141413]"
                      >
                        Profit Payout Account (Easypaisa, JazzCash or Bank)
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowPayoutBuilder((prev) => !prev)}
                        className="text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                      >
                        {showPayoutBuilder ? 'Close Builder' : 'Add / Change Option'}
                      </button>
                    </div>

                    {showPayoutBuilder && (
                      <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E5B54F]/50 space-y-2">
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['Easypaisa', 'JazzCash', 'Bank Transfer'] as AdvanceChannel[]).map(
                            (ch) => (
                              <button
                                key={ch}
                                type="button"
                                onClick={() => setPayoutChannel(ch)}
                                className={`py-1.5 px-2 rounded text-[11px] font-semibold border cursor-pointer ${
                                  payoutChannel === ch
                                    ? 'bg-[#111111] border-[#111111] text-[#E5B54F]'
                                    : 'bg-white border-[#E5E5E5] text-[#555555]'
                                }`}
                              >
                                {ch}
                              </button>
                            )
                          )}
                        </div>
                        {payoutChannel === 'Bank Transfer' && (
                          <input
                            type="text"
                            value={payoutBankInput}
                            onChange={(e) => setPayoutBankInput(e.target.value)}
                            placeholder="Bank Name (e.g. Meezan Bank, HBL)"
                            className="w-full h-8 px-2.5 text-xs bg-white border border-[#E5E5E5] rounded"
                          />
                        )}
                        <input
                          type="text"
                          value={payoutAcctInput}
                          onChange={(e) => setPayoutAcctInput(e.target.value)}
                          placeholder={
                            payoutChannel === 'Bank Transfer'
                              ? 'Account Number or IBAN'
                              : `${payoutChannel} Mobile Number (e.g. 0300-XXXXXXX)`
                          }
                          className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-[#E5E5E5] rounded"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const num = payoutAcctInput.trim();
                            if (num.length < 4) return;
                            const label =
                              payoutChannel === 'Bank Transfer' && payoutBankInput.trim()
                                ? `${payoutBankInput.trim()} · ${num}`
                                : `${payoutChannel} · ${num}`;
                            onUpdateReseller({
                              ...resellerProfile,
                              payoutAccount: label.slice(0, 120),
                            });
                            setPayoutAcctInput('');
                            setPayoutBankInput('');
                            setShowPayoutBuilder(false);
                            setResellerSavedNote(true);
                            window.setTimeout(() => setResellerSavedNote(false), 1800);
                          }}
                          className="w-full h-8 rounded bg-[#1C3D32] hover:bg-[#142D24] text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Set {payoutChannel} Payout Account
                        </button>
                      </div>
                    )}

                    <input
                      id="reseller-payout"
                      type="text"
                      value={resellerProfile.payoutAccount}
                      onChange={(e) =>
                        onUpdateReseller({ ...resellerProfile, payoutAccount: e.target.value })
                      }
                      placeholder="e.g. Easypaisa · 0300-XXXXXXX or IBAN"
                      className="w-full h-9 px-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    {resellerSavedNote ? (
                      <span className="text-xs font-medium text-[#1C3D32]">
                        Reseller profile saved.
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#666666]">
                        Profits settle weekly on delivered orders.
                      </span>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#111111] hover:bg-[#2A2A2E] text-white text-xs font-semibold rounded-md cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </div>
                </form>

                <a
                  href={getWhatsAppUrl(
                    `Hello Sindhora Reseller Helpline, I need assistance with my reseller account${
                      resellerProfile.businessName ? ` (${resellerProfile.businessName})` : ''
                    }.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 bg-white border border-[#EAEAEA] hover:border-[#1C3D32] rounded-xl text-xs font-semibold text-[#141413] flex items-center justify-between transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-[#1C3D32]" />
                    <span>WhatsApp Reseller Support Desk</span>
                  </span>
                  <span className="text-[#1C3D32] tabular-nums">{HELPLINE_DISPLAY_PHONE}</span>
                </a>
              </div>
            );
          })()}

          {/* ACCOUNT VIEW */}
          {view === 'account' && (
            <div className="space-y-4">
              {user ? (
                <div className="p-5 bg-[#0D0D0E] text-white border border-white/10 rounded-xl space-y-4">
                  <div className="flex items-center gap-4">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User avatar'}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-full object-cover border-2 border-[#E5B54F] shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-[#1C1C1F] text-[#E5B54F] flex items-center justify-center shrink-0 border border-[#E5B54F]/40">
                        <User className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-semibold text-white truncate">
                          {user.displayName || 'Sindhora Member'}
                        </h3>
                        {user.emailVerified && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-[#CFCAC0] truncate">{user.email}</p>
                      <p className="text-[11px] text-[#E5B54F] mt-0.5 tabular-nums">
                        {orders.length} {orders.length === 1 ? 'order' : 'orders'} ·{' '}
                        {savedProducts.length} wishlist items · Synced
                      </p>
                    </div>
                  </div>

                  {onSignOut && (
                    <button
                      type="button"
                      disabled={isSigningIn}
                      onClick={onSignOut}
                      className="w-full h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#E5B54F]" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="p-5 bg-[#0D0D0E] text-white border border-white/10 rounded-xl space-y-3.5">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-full bg-[#1C1C1F] text-[#E5B54F] flex items-center justify-center shrink-0 border border-[#E5B54F]/30">
                      <LogIn className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Sign In to Your Sindhora Account
                      </h3>
                      <p className="text-xs text-[#CFCAC0]">
                        Sync wishlist, orders & reseller settings across devices.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => {
                      if (onGoogleSignIn) {
                        onGoogleSignIn();
                      } else if (onOpenLogin) {
                        onOpenLogin();
                      }
                    }}
                    className="w-full h-10 rounded-lg bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{isSigningIn ? 'Connecting Google...' : 'Continue with Google'}</span>
                  </button>
                </div>
              )}

              {/* Preferred / Default Payment Method Switcher */}
              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#A6761E]" />
                    <span className="font-semibold text-[#141413]">Default Payment Method</span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#1C3D32]">
                    {paymentMethod === 'cod'
                      ? 'COD'
                      : paymentMethod === 'advance'
                      ? 'Advance'
                      : 'Card'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'cod', label: 'Cash on Delivery' },
                      { id: 'advance', label: 'Advance Pay' },
                      { id: 'card', label: 'Debit / Card' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectPaymentMethod(opt.id)}
                      className={`h-8 px-2 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'bg-[#111111] border-[#111111] text-[#E5B54F]'
                          : 'bg-[#F8F8F8] border-[#E5E5E5] text-[#555555] hover:text-[#141413]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#EAEAEA] rounded-xl divide-y divide-[#EAEAEA] text-xs">
                <button
                  type="button"
                  onClick={() => setView('orderHistory')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 font-medium text-[#141413]">
                    <Clock className="w-3.5 h-3.5 text-[#A6761E]" />
                    <span>Order History</span>
                  </span>
                  <span className="text-[#A6761E] font-semibold tabular-nums">
                    {orders.length} {orders.length === 1 ? 'order' : 'orders'} · View
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('reseller')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                >
                  <span className="font-medium text-[#141413]">Reseller & Dropship Hub</span>
                  <span className="text-[#A6761E] font-semibold">
                    {resellerProfile.enabled
                      ? 'Active (15% Off)'
                      : resellerProfile.joiningFeePaid
                      ? 'Re-activate'
                      : `Join · ${formatCurrency(RESELLER_JOINING_FEE_PKR, currency)}`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('orders')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                >
                  <span className="font-medium text-[#141413]">Track Recent Orders</span>
                  <span className="tabular-nums text-[#666666]">{orders.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('saved')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                >
                  <span className="font-medium text-[#141413]">Saved Wishlist</span>
                  <span className="tabular-nums text-[#666666]">{savedProducts.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setView('bag')}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                >
                  <span className="font-medium text-[#141413]">Active Shopping Cart</span>
                  <span className="tabular-nums text-[#666666]">{totalCartCount}</span>
                </button>
                {onOpenMobileApp && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenMobileApp();
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                  >
                    <span className="font-medium text-[#141413]">Mobile App (iOS & Android)</span>
                    <span className="text-[#A6761E] font-semibold">Install / Export</span>
                  </button>
                )}
                {onOpenManageApp && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenManageApp();
                    }}
                    className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-[#F7F7F7] cursor-pointer"
                  >
                    <span className="font-medium text-[#141413]">Sindhora Manage App</span>
                    <span className="text-[#1C3D32] font-semibold">Switch App</span>
                  </button>
                )}
              </div>

              {/* Order History Preview Card inside Account */}
              <div className="bg-white border border-[#EAEAEA] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#A6761E]" />
                    <h4 className="text-xs font-bold text-[#141413] uppercase tracking-wider">
                      Recent Order History
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setView('orderHistory')}
                    className="text-[11px] font-semibold text-[#A6761E] hover:underline cursor-pointer"
                  >
                    View All ({orders.length})
                  </button>
                </div>

                {orders.length === 0 ? (
                  <p className="text-xs text-[#666666] py-2">
                    You haven&apos;t placed any orders yet. Completed orders will appear here with
                    their status, items, and total price.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.slice(0, 2).map((order) => (
                      <div
                        key={`acct-hist-${order.orderNumber}`}
                        className="p-3 rounded-lg bg-[#F8F8F8] border border-[#EAEAEA] space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#141413] tabular-nums">
                            #{order.orderNumber} · {order.createdAt}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              (order.trackingStage ?? 1) >= 3
                                ? 'bg-[#ECFDF5] text-[#1C3D32]'
                                : 'bg-[#FFFBEB] text-[#A6761E]'
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#555555] truncate">
                          {order.items
                            .map((it) => `${it.name} × ${it.quantity}`)
                            .join(', ')}
                        </p>
                        <div className="flex items-center justify-between pt-1 border-t border-[#EAEAEA]">
                          <span className="text-[11px] text-[#666666]">
                            {order.items.reduce((s, it) => s + it.quantity, 0)}{' '}
                            {order.items.reduce((s, it) => s + it.quantity, 0) === 1
                              ? 'item'
                              : 'items'}
                          </span>
                          <span className="font-bold text-[#141413] tabular-nums">
                            {formatCurrency(order.totalPkr, currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ORDER HISTORY VIEW (ACCOUNT SUB-VIEW) */}
          {view === 'orderHistory' && (() => {
            const totalSpentPkr = orders.reduce((sum, o) => sum + o.totalPkr, 0);
            const normalizedQ = historyQuery.trim().toLowerCase();
            const filteredHistory = orders.filter((order) => {
              const stage = order.trackingStage ?? 1;
              if (historyFilter === 'active' && stage >= 3) return false;
              if (historyFilter === 'delivered' && stage < 3) return false;
              if (!normalizedQ) return true;
              const matchesOrder =
                order.orderNumber.toLowerCase().includes(normalizedQ) ||
                order.status.toLowerCase().includes(normalizedQ);
              const matchesItem = order.items.some((it) =>
                it.name.toLowerCase().includes(normalizedQ)
              );
              return matchesOrder || matchesItem;
            });

            return (
              <div className="space-y-4">
                {/* Summary KPI Strip */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 bg-white border border-[#EAEAEA] rounded-xl">
                    <p className="text-[11px] text-[#666666]">Past Orders</p>
                    <p className="text-lg font-bold text-[#141413] tabular-nums mt-0.5">
                      {orders.length}
                    </p>
                  </div>
                  <div className="p-3.5 bg-white border border-[#EAEAEA] rounded-xl">
                    <p className="text-[11px] text-[#666666]">Total Spent</p>
                    <p className="text-lg font-bold text-[#1C3D32] tabular-nums mt-0.5">
                      {formatCurrency(totalSpentPkr, currency)}
                    </p>
                  </div>
                </div>

                {/* Search & Filter Bar */}
                <div className="bg-white border border-[#EAEAEA] rounded-xl p-3.5 space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={historyQuery}
                      onChange={(e) => setHistoryQuery(e.target.value)}
                      placeholder="Filter by Order # or product name..."
                      className="w-full h-9 pl-8 pr-3 text-xs bg-[#F8F8F8] border border-[#E5E5E5] rounded-md text-[#141413] placeholder:text-[#888888] focus:outline-none focus:border-[#111111]"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'all', label: `All (${orders.length})` },
                        {
                          id: 'active',
                          label: `Active (${orders.filter((o) => (o.trackingStage ?? 1) < 3).length})`,
                        },
                        {
                          id: 'delivered',
                          label: `Delivered (${orders.filter((o) => (o.trackingStage ?? 1) >= 3).length})`,
                        },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setHistoryFilter(f.id)}
                        className={`h-8 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                          historyFilter === f.id
                            ? 'bg-[#111111] border-[#111111] text-[#E5B54F]'
                            : 'bg-[#F8F8F8] border-[#E5E5E5] text-[#555555] hover:text-[#141413]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Orders List */}
                {filteredHistory.length === 0 ? (
                  <div className="bg-white border border-[#EAEAEA] rounded-xl p-8 text-center space-y-2">
                    <Clock className="w-7 h-7 text-[#A6761E] mx-auto" strokeWidth={1.5} />
                    <p className="font-display text-base text-[#141413]">
                      {orders.length === 0 ? 'No past orders yet' : 'No matching orders found'}
                    </p>
                    <p className="text-xs text-[#666666]">
                      {orders.length === 0
                        ? 'Your completed checkouts will appear here with order status, products, and total price.'
                        : 'Try clearing your search or switching the status filter.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filteredHistory.map((order) => {
                      const isDelivered = (order.trackingStage ?? 1) >= 3;
                      return (
                        <div
                          key={`history-${order.orderNumber}`}
                          className="bg-white border border-[#EAEAEA] rounded-xl overflow-hidden"
                        >
                          {/* Header Row: Order #, Date, Status */}
                          <div className="px-4 py-3 bg-[#FAFAFA] border-b border-[#EAEAEA] flex items-center justify-between gap-2">
                            <div>
                              <p className="text-xs font-bold text-[#141413] tabular-nums">
                                Order #{order.orderNumber}
                              </p>
                              <p className="text-[11px] text-[#666666]">{order.createdAt}</p>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-md text-[10px] font-semibold ${
                                isDelivered
                                  ? 'bg-[#ECFDF5] text-[#1C3D32] border border-[#A7F3D0]'
                                  : 'bg-[#FFFBEB] text-[#A6761E] border border-[#E5B54F]/40'
                              }`}
                            >
                              {order.status}
                            </span>
                          </div>

                          {/* Products List */}
                          <ul className="divide-y divide-[#F0F0F0] px-4">
                            {order.items.map((item, idx) => {
                              const matchedProduct = catalogProducts.find(
                                (p) => p.id === item.productId
                              );
                              return (
                                <li
                                  key={`hist-item-${order.orderNumber}-${item.productId}-${idx}`}
                                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-10 h-10 rounded-md bg-[#F7F7F7] border border-[#EAEAEA] overflow-hidden shrink-0">
                                      <ResilientImage
                                        src={matchedProduct?.image}
                                        vectorType={matchedProduct?.vectorType}
                                        alt={item.name}
                                        fallbackTitle={item.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <p className="font-semibold text-[#141413] truncate">
                                        {item.name}
                                      </p>
                                      <p className="text-[11px] text-[#666666] truncate tabular-nums">
                                        {item.variantName} × {item.quantity}
                                      </p>
                                      {item.isCustomized && (
                                        <p className="text-[10px] font-semibold text-[#A6761E] truncate">
                                          Customized (30% Advance)
                                          {item.customNote ? ` · ${item.customNote}` : ''}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <span className="font-semibold text-[#141413] tabular-nums shrink-0">
                                    {formatCurrency(item.unitPricePkr * item.quantity, currency)}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>

                          {/* Total Price & Track Action Footer */}
                          <div className="px-4 py-3 bg-[#F8F8F8] border-t border-[#EAEAEA] flex items-center justify-between gap-3 text-xs">
                            <div>
                              <span className="text-[11px] text-[#666666]">
                                Total Price ({order.paymentMethod.toUpperCase()}):{' '}
                              </span>
                              <span className="font-bold text-sm text-[#141413] tabular-nums">
                                {formatCurrency(order.totalPkr, currency)}
                              </span>
                              <p className="text-[10px] text-[#777777] tabular-nums mt-0.5">
                                Delivery Charges:{' '}
                                {order.shippingPkr === 0
                                  ? 'Free'
                                  : formatCurrency(order.shippingPkr, currency)}
                                {(order.codTaxPkr || 0) > 0 &&
                                  ` · COD Gov. Tax: ${formatCurrency(order.codTaxPkr || 0, currency)}`}
                                {(order.resellerTaxPkr || 0) > 0 &&
                                  ` · Sindhora Tax: ${formatCurrency(order.resellerTaxPkr || 0, currency)}`}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedOrderNum(order.orderNumber);
                                setView('orders');
                              }}
                              className="px-3 py-1.5 rounded-md border border-[#E5E5E5] bg-white hover:border-[#111111] text-[11px] font-semibold text-[#141413] cursor-pointer shrink-0"
                            >
                              Track Details
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Footer */}
        {view === 'bag' && detailedItems.length > 0 && (
          <div className="px-6 py-4 border-t border-[#EAEAEA] bg-white space-y-3">
            <div className="space-y-1.5 text-xs text-[#666666]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums text-[#141413] font-semibold">
                  {formatCurrency(subtotalPkr, currency)}
                </span>
              </div>
              {discountPkr > 0 && (
                <div className="flex justify-between text-[#1C3D32]">
                  <span>
                    {resellerProfile.enabled && appliedPromo
                      ? `Reseller 15% + ${appliedPromo}`
                      : resellerProfile.enabled
                      ? 'Reseller Wholesale (15%)'
                      : `Discount (${appliedPromo})`}
                  </span>
                  <span className="tabular-nums">-{formatCurrency(discountPkr, currency)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>
                  {activeDeliveryConfig.chargeType === 'per_order' && shippingPkr > 0
                    ? 'Delivery Charges (Per Order)'
                    : 'Delivery Charges'}
                </span>
                <span className="tabular-nums text-[#141413] font-medium">
                  {shippingPkr === 0 ? 'Free' : formatCurrency(shippingPkr, currency)}
                </span>
              </div>
              {codTaxPkr > 0 && (
                <div className="flex justify-between">
                  <span>Government Tax (COD)</span>
                  <span className="tabular-nums text-[#141413] font-medium">
                    {formatCurrency(codTaxPkr, currency)}
                  </span>
                </div>
              )}
              {resellerTaxPkr > 0 && (
                <div className="flex justify-between text-[#A6761E] font-medium">
                  <span>Sindhora Tax (Reseller Per Order)</span>
                  <span className="tabular-nums">{formatCurrency(resellerTaxPkr, currency)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#141413] pt-2 border-t border-[#EAEAEA]">
                <span>{resellerProfile.enabled ? 'Wholesale Total' : 'Total'}</span>
                <span className="tabular-nums">{formatCurrency(totalPkr, currency)}</span>
              </div>
            </div>

            {hasCustomizedItems && (
              <p className="text-[10px] font-medium text-[#A6761E] bg-[#FFFBEB] border border-[#E5B54F]/50 rounded-md px-2.5 py-1.5">
                Customized product in cart: 30% Advance Payment (or Card) required; COD disabled.
              </p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 text-xs">
              <span className="text-[11px] font-medium text-[#555555]">Payment Method:</span>
              <div className="inline-flex items-center gap-1">
                {(
                  [
                    { id: 'cod', label: 'COD' },
                    { id: 'advance', label: 'Advance' },
                    { id: 'card', label: 'Card' },
                  ] as const
                ).map((opt) => {
                  const codDisabled = opt.id === 'cod' && hasCustomizedItems;
                  return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={codDisabled}
                    onClick={() => handleSelectPaymentMethod(opt.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold border transition-colors ${
                      codDisabled
                        ? 'bg-[#F5F5F5] border-[#EAEAEA] text-[#AAAAAA] cursor-not-allowed'
                        : paymentMethod === opt.id
                        ? 'bg-[#111111] border-[#111111] text-[#E5B54F] cursor-pointer'
                        : 'bg-[#F8F8F8] border-[#E5E5E5] text-[#555555] hover:text-[#141413] cursor-pointer'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setView('checkout')}
              className="w-full h-11 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Order Now — {formatCurrency(totalPkr, currency)}
            </button>
          </div>
        )}

        {view === 'checkout' && (
          <div className="px-6 py-4 border-t border-[#EAEAEA] bg-white space-y-2.5">
            <div className="flex justify-between text-sm font-bold text-[#141413]">
              <span>Order Total</span>
              <span className="tabular-nums">{formatCurrency(totalPkr, currency)}</span>
            </div>
            <button
              type="submit"
              form="checkout-form"
              className="w-full h-11 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              {paymentMethod === 'cod'
                ? `Order Now (COD) — ${formatCurrency(totalPkr, currency)}`
                : paymentMethod === 'advance'
                ? `Order Now (Advance ${formatCurrency(advanceDueNowPkr, currency)})`
                : `Order Now (Card) — ${formatCurrency(totalPkr, currency)}`}
            </button>
          </div>
        )}

        {view === 'confirmation' && (
          <div className="px-6 py-4 border-t border-[#EAEAEA] bg-white grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (latestOrder) {
                  setExpandedOrderNum(latestOrder.orderNumber);
                }
                setView('orders');
              }}
              className="h-11 bg-[#E5B54F] hover:bg-[#D4A13E] text-[#111111] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => {
                setView('bag');
                onClose();
              }}
              className="h-11 bg-[#111111] hover:bg-[#2A2A2E] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
