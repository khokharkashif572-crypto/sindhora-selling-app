/**
 * Payload-First Security Test Specification Runner for Sindhora Firestore Rules.
 * Documents and validates the Dirty Dozen adversarial payloads against the schema constraints.
 */

export interface AdversarialCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
  reason: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 'DD-01',
    targetPath: '/users/user_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Unauthenticated read blocked by Master Gate isSignedIn().',
  },
  {
    id: 'DD-02',
    targetPath: '/users/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Cross-user PII read blocked by isOwner(userId) || isAdmin().',
  },
  {
    id: 'DD-03',
    targetPath: '/users/attacker_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'attacker_uid', role: 'admin' },
    reason: 'Self-assigned admin role blocked by incoming().role == "customer".',
  },
  {
    id: 'DD-04',
    targetPath: '/users/user_1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'admin' },
    reason: 'Role elevation blocked by incoming().role == existing().role and affectedKeys allowlist.',
  },
  {
    id: 'DD-05',
    targetPath: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'user_1', isVipFree: true },
    reason: 'Ghost field rejected by data.keys().hasOnly(...).',
  },
  {
    id: 'DD-06',
    targetPath: '/users/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    reason: 'Unverified admin email spoof rejected by isVerified() checking email_verified == true.',
  },
  {
    id: 'DD-07',
    targetPath: `/users/${'a'.repeat(200)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Oversized document ID rejected by isValidId().',
  },
  {
    id: 'DD-08',
    targetPath: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    reason: 'Client-spoofed timestamp rejected by createdAt == request.time.',
  },
  {
    id: 'DD-09',
    targetPath: '/users/user_1/orders/SND-1041',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    reason: 'Orphaned order rejected by exists(/databases/$(database)/documents/users/$(userId)).',
  },
  {
    id: 'DD-10',
    targetPath: '/users/user_1/orders/SND-1041',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { userId: 'victim_uid', orderNumber: 'SND-1041' },
    reason: 'Order userId spoofing rejected by incoming().userId == request.auth.uid.',
  },
  {
    id: 'DD-11',
    targetPath: '/users/user_1/orders/SND-1041',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { status: 'Refunded' },
    reason: 'Terminal state locking blocks non-admin updates when existing().trackingStage >= 3.',
  },
  {
    id: 'DD-12',
    targetPath: '/users/user_1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { savedIds: Array.from({ length: 150 }, (_, i) => `item-${i}`) },
    reason: 'Oversized savedIds array rejected by data.savedIds.size() <= 100.',
  },
];
