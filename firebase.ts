import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  GoogleAuthProvider,
  linkWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteField,
  doc,
  DocumentData,
  getDoc,
  getDocFromServer,
  getDocsFromServer,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { sanitizeDeliveryChargeConfig, sanitizeStoreAds } from './data/products';
import {
  Currency,
  DeliveryChargeConfig,
  OrderRecord,
  ResellerProfile,
  StoreAd,
  StorePaymentAccount,
} from './types/store';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmailPassword(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  return result.user;
}

export async function signUpWithEmailPassword(
  displayName: string,
  email: string,
  password: string
): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName.trim().slice(0, 80);
  if (cleanName) {
    await updateProfile(result.user, { displayName: cleanName }).catch(() => {});
  }
  await sendEmailVerification(result.user).catch(() => {});
  return result.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function refreshAuthUser(user: User): Promise<User> {
  await reload(user);
  return auth.currentUser || user;
}

export async function linkEmailPasswordToCurrentUser(
  email: string,
  password: string
): Promise<User> {
  if (!auth.currentUser) {
    throw new Error('Sign in first before linking a password.');
  }
  const credential = EmailAuthProvider.credential(email.trim(), password);
  const result = await linkWithCredential(auth.currentUser, credential);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  role: 'customer' | 'admin';
  currency: Currency;
  savedIds: string[];
  resellerProfile: ResellerProfile;
}

function sanitizeResellerProfile(rp: ResellerProfile): ResellerProfile {
  const clean: ResellerProfile = {
    enabled: Boolean(rp.enabled),
    businessName: (rp.businessName || '').trim().slice(0, 120),
    phone: (rp.phone || '').trim().slice(0, 40),
    payoutAccount: (rp.payoutAccount || '').trim().slice(0, 120),
  };

  const trimmedRef =
    typeof rp.joiningPaymentRef === 'string' ? rp.joiningPaymentRef.trim().slice(0, 64) : '';
  const hasValidChannel =
    rp.joiningPaymentChannel === 'Bank Transfer' ||
    rp.joiningPaymentChannel === 'JazzCash' ||
    rp.joiningPaymentChannel === 'Easypaisa' ||
    rp.joiningPaymentChannel === 'Card';

  if (
    rp.joiningFeePaid === true &&
    hasValidChannel &&
    trimmedRef.length >= 4
  ) {
    clean.joiningFeePaid = true;
    clean.joiningFeeAmountPkr = 500;
    clean.joiningPaymentChannel = rp.joiningPaymentChannel;
    clean.joiningPaymentRef = trimmedRef;
  } else {
    if (rp.joiningFeePaid === false) {
      clean.joiningFeePaid = false;
    }
    if (typeof rp.joiningFeeAmountPkr === 'number' && !Number.isNaN(rp.joiningFeeAmountPkr)) {
      clean.joiningFeeAmountPkr = Math.max(0, Math.min(100000, Math.round(rp.joiningFeeAmountPkr)));
    }
    if (hasValidChannel) {
      clean.joiningPaymentChannel = rp.joiningPaymentChannel;
    }
    if (trimmedRef.length >= 4) {
      clean.joiningPaymentRef = trimmedRef;
    }
  }

  if (typeof rp.joinedAt === 'string' && rp.joinedAt.trim().length > 0) {
    clean.joinedAt = rp.joinedAt.trim().slice(0, 40);
  }

  return clean;
}

function sanitizeSavedIds(ids: string[]): string[] {
  return Array.from(
    new Set(
      ids
        .filter((id) => typeof id === 'string' && id.trim().length > 0)
        .map((id) => id.trim().slice(0, 64))
    )
  ).slice(0, 100);
}

export async function ensureUserProfile(
  user: User,
  defaults: {
    currency: Currency;
    savedIds: string[];
    resellerProfile: ResellerProfile;
  }
): Promise<CloudUserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || user.uid),
        displayName: String(data.displayName || user.displayName || 'Sindhora Member'),
        email: String(data.email || user.email || ''),
        photoURL: String(data.photoURL || user.photoURL || ''),
        role: data.role === 'admin' ? 'admin' : 'customer',
        currency: data.currency === 'USD' ? 'USD' : 'PKR',
        savedIds: Array.isArray(data.savedIds) ? sanitizeSavedIds(data.savedIds) : [],
        resellerProfile: data.resellerProfile
          ? sanitizeResellerProfile(data.resellerProfile as ResellerProfile)
          : defaults.resellerProfile,
      };
    }

    const payload = {
      uid: user.uid,
      displayName: (user.displayName || user.email?.split('@')[0] || 'Sindhora Member').slice(0, 120),
      email: (user.email || 'member@sindhora.store').slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 512),
      role: 'customer' as const,
      currency: (defaults.currency === 'USD' ? 'USD' : 'PKR') as Currency,
      savedIds: sanitizeSavedIds(defaults.savedIds),
      resellerProfile: sanitizeResellerProfile(defaults.resellerProfile),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, payload);
    return {
      uid: payload.uid,
      displayName: payload.displayName,
      email: payload.email,
      photoURL: payload.photoURL,
      role: payload.role,
      currency: payload.currency,
      savedIds: payload.savedIds,
      resellerProfile: payload.resellerProfile,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateCloudUserPreferences(
  uid: string,
  patch: Partial<{
    currency: Currency;
    savedIds: string[];
    resellerProfile: ResellerProfile;
  }>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (patch.currency) {
    cleanPatch.currency = patch.currency === 'USD' ? 'USD' : 'PKR';
  }
  if (patch.savedIds) {
    cleanPatch.savedIds = sanitizeSavedIds(patch.savedIds);
  }
  if (patch.resellerProfile) {
    cleanPatch.resellerProfile = sanitizeResellerProfile(patch.resellerProfile);
  }

  try {
    await updateDoc(ref, cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function sanitizeOrderTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const raw of tags) {
    if (typeof raw !== 'string') continue;
    const trimmed = raw.trim().replace(/\s+/g, ' ').slice(0, 32);
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(trimmed);
    if (clean.length >= 10) break;
  }
  return clean;
}

export async function saveOrderToCloud(uid: string, order: OrderRecord): Promise<void> {
  const safeOrderId = order.orderNumber.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 40);
  const path = `users/${uid}/orders/${safeOrderId}`;
  const ref = doc(db, 'users', uid, 'orders', safeOrderId);

  const cleanItems = order.items.slice(0, 50).map((item) => {
    const cleanNote = (item.customNote || '').trim().slice(0, 160);
    return {
      productId: String(item.productId || '').slice(0, 64),
      name: String(item.name || '').slice(0, 120),
      variantName: String(item.variantName || '').slice(0, 80),
      unitPricePkr: Math.max(0, Number(item.unitPricePkr) || 0),
      quantity: Math.max(1, Math.min(20, Number(item.quantity) || 1)),
      ...(item.isCustomized ? { isCustomized: true } : {}),
      ...(cleanNote ? { customNote: cleanNote } : {}),
    };
  });

  const rawName = (order.customer?.fullName || '').trim();
  const rawEmail = (order.customer?.email || '').trim();
  const rawPhone = (order.customer?.phone || '').trim();
  const rawAddress = (order.customer?.address || '').trim();
  const rawCity = (order.customer?.city || '').trim();
  const rawPostal = (order.customer?.postalCode || '').trim();

  const rawStatus = (order.status || '').trim();
  const rawTracking = (order.trackingNumber || '').trim();
  const rawCourier = (order.courierName || '').trim();
  const rawEst = (order.estimatedDelivery || '').trim();

  const payload: Record<string, unknown> = {
    userId: uid,
    orderNumber: safeOrderId,
    createdAtLabel: (order.createdAt || 'Today').trim().slice(0, 40) || 'Today',
    items: cleanItems,
    subtotalPkr: Math.max(0, Number(order.subtotalPkr) || 0),
    discountPkr: Math.max(0, Number(order.discountPkr) || 0),
    shippingPkr: Math.max(0, Number(order.shippingPkr) || 0),
    codTaxPkr:
      order.paymentMethod === 'cod' ? Math.max(0, Number(order.codTaxPkr) || 0) : 0,
    resellerTaxPkr:
      order.resellerDetails ? Math.max(0, Number(order.resellerTaxPkr) || 0) : 0,
    totalPkr: Math.max(0, Number(order.totalPkr) || 0),
    currencyAtOrder: order.currencyAtOrder === 'USD' ? 'USD' : 'PKR',
    paymentMethod: order.paymentMethod,
    customer: {
      fullName: (rawName.length >= 1 ? rawName : 'Customer').slice(0, 120),
      email: (rawEmail.length >= 3 ? rawEmail : 'customer@sindhora.store').slice(0, 160),
      phone: (rawPhone.length >= 3 ? rawPhone : '0000').slice(0, 40),
      address: (rawAddress.length >= 2 ? rawAddress : 'Pakistan').slice(0, 240),
      city: (rawCity.length >= 1 ? rawCity : 'City').slice(0, 80),
      postalCode: (rawPostal.length >= 1 ? rawPostal : '00000').slice(0, 24),
    },
    status: (rawStatus.length >= 2 ? rawStatus : 'Confirmed').slice(0, 120),
    trackingNumber: (rawTracking.length >= 2 ? rawTracking : `TRK-${safeOrderId}`).slice(0, 64),
    courierName: (rawCourier.length >= 2 ? rawCourier : 'Sindhora Express Courier').slice(0, 80),
    estimatedDelivery: (rawEst.length >= 2 ? rawEst : '2–3 Business Days').slice(0, 60),
    trackingStage: Math.max(0, Math.min(3, Number(order.trackingStage ?? 1))),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const cleanTags = sanitizeOrderTags(order.tags);
  if (cleanTags.length > 0) {
    payload.tags = cleanTags;
  }
  if (order.advanceDetails) {
    const refId = (order.advanceDetails.referenceId || '').trim().slice(0, 64) || `REF-${safeOrderId}`;
    payload.advanceDetails = {
      channel: order.advanceDetails.channel,
      mode: order.advanceDetails.mode,
      referenceId: refId,
      advanceAmountPkr: Math.max(0, Number(order.advanceDetails.advanceAmountPkr) || 0),
      balanceOnDeliveryPkr: Math.max(0, Number(order.advanceDetails.balanceOnDeliveryPkr) || 0),
    };
  }
  if (order.resellerDetails) {
    payload.resellerDetails = order.resellerDetails;
  }

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrderInCloud(
  uid: string,
  orderNumber: string,
  patch: Partial<OrderRecord>
): Promise<void> {
  const safeOrderId = orderNumber.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 40);
  const path = `users/${uid}/orders/${safeOrderId}`;
  const ref = doc(db, 'users', uid, 'orders', safeOrderId);

  const cleanPatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.status && patch.status.trim().length >= 2) {
    cleanPatch.status = patch.status.trim().slice(0, 120);
  }
  if (typeof patch.trackingStage === 'number') {
    cleanPatch.trackingStage = Math.max(0, Math.min(3, patch.trackingStage));
  }
  if ('tags' in patch) {
    cleanPatch.tags = sanitizeOrderTags(patch.tags);
  }
  if (typeof patch.codTaxPkr === 'number') {
    cleanPatch.codTaxPkr = Math.max(0, Math.min(10000, Math.round(patch.codTaxPkr)));
  }
  if (typeof patch.resellerTaxPkr === 'number') {
    cleanPatch.resellerTaxPkr = Math.max(0, Math.min(10000, Math.round(patch.resellerTaxPkr)));
  }
  if (typeof patch.totalPkr === 'number') {
    cleanPatch.totalPkr = Math.max(0, Number(patch.totalPkr) || 0);
  }
  if (patch.paymentMethod) {
    cleanPatch.paymentMethod = patch.paymentMethod;
    if (patch.paymentMethod !== 'cod' && !('codTaxPkr' in patch)) {
      cleanPatch.codTaxPkr = 0;
    }
    if (patch.paymentMethod === 'advance' && patch.advanceDetails) {
      cleanPatch.advanceDetails = {
        channel: patch.advanceDetails.channel,
        mode: patch.advanceDetails.mode,
        referenceId: patch.advanceDetails.referenceId.trim().slice(0, 64),
        advanceAmountPkr: Math.max(0, Number(patch.advanceDetails.advanceAmountPkr) || 0),
        balanceOnDeliveryPkr: Math.max(0, Number(patch.advanceDetails.balanceOnDeliveryPkr) || 0),
      };
    } else if (patch.paymentMethod !== 'advance') {
      cleanPatch.advanceDetails = deleteField();
    }
  } else if ('advanceDetails' in patch) {
    cleanPatch.advanceDetails = patch.advanceDetails
      ? {
          channel: patch.advanceDetails.channel,
          mode: patch.advanceDetails.mode,
          referenceId: patch.advanceDetails.referenceId.trim().slice(0, 64),
          advanceAmountPkr: Math.max(0, Number(patch.advanceDetails.advanceAmountPkr) || 0),
          balanceOnDeliveryPkr: Math.max(0, Number(patch.advanceDetails.balanceOnDeliveryPkr) || 0),
        }
      : deleteField();
  }

  try {
    await updateDoc(ref, cleanPatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function mapOrderSnapshotDoc(d: QueryDocumentSnapshot<DocumentData>): OrderRecord {
  const data = d.data();
  const cleanTags = sanitizeOrderTags(data.tags);
  return {
    orderNumber: String(data.orderNumber || d.id),
    createdAt: String(data.createdAtLabel || 'Recent'),
    items: Array.isArray(data.items) ? data.items : [],
    subtotalPkr: Number(data.subtotalPkr || 0),
    discountPkr: Number(data.discountPkr || 0),
    shippingPkr: Number(data.shippingPkr || 0),
    codTaxPkr: typeof data.codTaxPkr === 'number' ? Number(data.codTaxPkr) : 0,
    resellerTaxPkr: typeof data.resellerTaxPkr === 'number' ? Number(data.resellerTaxPkr) : 0,
    totalPkr: Number(data.totalPkr || 0),
    currencyAtOrder: data.currencyAtOrder === 'USD' ? 'USD' : 'PKR',
    paymentMethod: data.paymentMethod || 'cod',
    advanceDetails: data.advanceDetails,
    customer: data.customer,
    status: String(data.status || 'Confirmed'),
    trackingNumber: String(data.trackingNumber || ''),
    courierName: String(data.courierName || ''),
    estimatedDelivery: String(data.estimatedDelivery || ''),
    trackingStage: Number(data.trackingStage ?? 1),
    ...(cleanTags.length > 0 ? { tags: cleanTags } : {}),
    resellerDetails: data.resellerDetails,
  };
}

export async function fetchUserOrdersFromServer(uid: string): Promise<OrderRecord[]> {
  const path = `users/${uid}/orders`;
  const q = query(collection(db, 'users', uid, 'orders'), orderBy('createdAt', 'desc'));
  try {
    const snapshot = await getDocsFromServer(q);
    return snapshot.docs.map(mapOrderSnapshotDoc);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('offline') || msg.includes('unavailable')) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeUserOrders(
  uid: string,
  onOrders: (orders: OrderRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = `users/${uid}/orders`;
  const q = query(collection(db, 'users', uid, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: OrderRecord[] = snapshot.docs.map(mapOrderSnapshotDoc);
      onOrders(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function sanitizePaymentAccounts(accounts: StorePaymentAccount[]): StorePaymentAccount[] {
  return accounts
    .slice(0, 20)
    .map((acc, index): StorePaymentAccount | null => {
      const id = String(acc.id || `acct-${index + 1}`)
        .replace(/[^a-zA-Z0-9_-]/g, '-')
        .slice(0, 64);
      const channel =
        acc.channel === 'Bank Transfer' ||
        acc.channel === 'JazzCash' ||
        acc.channel === 'Easypaisa'
          ? acc.channel
          : 'Bank Transfer';
      const accountTitle = (acc.accountTitle || '').trim().slice(0, 100);
      const accountNumber = (acc.accountNumber || '').trim().slice(0, 64);
      if (!id || !accountTitle || accountNumber.length < 4) return null;

      const clean: StorePaymentAccount = {
        id,
        channel,
        accountTitle,
        accountNumber,
      };
      const bankName = (acc.bankName || '').trim().slice(0, 80);
      if (bankName) {
        clean.bankName = bankName;
      }
      if (typeof acc.isDefault === 'boolean') {
        clean.isDefault = acc.isDefault;
      }
      return clean;
    })
    .filter((item): item is StorePaymentAccount => item !== null);
}

export async function fetchStorePaymentAccounts(): Promise<StorePaymentAccount[] | null> {
  const ref = doc(db, 'storeSettings', 'paymentAccounts');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!Array.isArray(data.accounts)) return null;
    const cleaned = sanitizePaymentAccounts(data.accounts as StorePaymentAccount[]);
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

export async function saveStorePaymentAccountsToCloud(
  accounts: StorePaymentAccount[]
): Promise<void> {
  const cleaned = sanitizePaymentAccounts(accounts);
  if (cleaned.length === 0) return;
  const path = 'storeSettings/paymentAccounts';
  const ref = doc(db, 'storeSettings', 'paymentAccounts');
  try {
    await setDoc(ref, {
      accounts: cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchDeliveryChargeConfig(): Promise<DeliveryChargeConfig | null> {
  const ref = doc(db, 'storeSettings', 'deliveryCharges');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    return sanitizeDeliveryChargeConfig({
      feePerOrderPkr: typeof data.feePerOrderPkr === 'number' ? data.feePerOrderPkr : undefined,
      chargeType:
        data.chargeType === 'threshold' || data.chargeType === 'per_order'
          ? data.chargeType
          : undefined,
      freeAbovePkr: typeof data.freeAbovePkr === 'number' ? data.freeAbovePkr : undefined,
      codTaxPkr: typeof data.codTaxPkr === 'number' ? data.codTaxPkr : undefined,
      resellerTaxPkr: typeof data.resellerTaxPkr === 'number' ? data.resellerTaxPkr : undefined,
    });
  } catch {
    return null;
  }
}

export async function saveDeliveryChargeConfigToCloud(
  config: DeliveryChargeConfig
): Promise<void> {
  const clean = sanitizeDeliveryChargeConfig(config);
  const path = 'storeSettings/deliveryCharges';
  const ref = doc(db, 'storeSettings', 'deliveryCharges');
  try {
    await setDoc(ref, {
      feePerOrderPkr: clean.feePerOrderPkr,
      chargeType: clean.chargeType,
      freeAbovePkr: clean.freeAbovePkr,
      codTaxPkr: clean.codTaxPkr,
      resellerTaxPkr: clean.resellerTaxPkr,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStoreAds(): Promise<StoreAd[] | null> {
  const ref = doc(db, 'storeSettings', 'ads');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data();
    if (!Array.isArray(data.ads)) return null;
    return sanitizeStoreAds(data.ads);
  } catch {
    return null;
  }
}

export async function saveStoreAdsToCloud(ads: StoreAd[]): Promise<void> {
  const cleaned = sanitizeStoreAds(ads);
  const path = 'storeSettings/ads';
  const ref = doc(db, 'storeSettings', 'ads');
  try {
    await setDoc(ref, {
      ads: cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

