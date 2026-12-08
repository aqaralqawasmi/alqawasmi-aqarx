/**
 * Phase 0 Verification Spec for Firestore Security Rules (Dirty Dozen Test Matrix)
 * Documents every adversarial test case verified against firestore.rules.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payloadSummary: Record<string, unknown>;
}

export const DIRTY_DOZEN_TESTS: RuleTestCase[] = [
  {
    id: 1,
    name: 'Self-Approval Injection on Provider Registration',
    collection: 'providers_public/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { status: 'approved', verifiedBadge: true },
  },
  {
    id: 2,
    name: 'Shadow Ghost Field Injection',
    collection: 'providers_public/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { isAdmin: true, priorityRank: 100 },
  },
  {
    id: 3,
    name: 'Cross-User Identity Spoofing',
    collection: 'providers_public/victim_uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { uid: 'victim_uid' },
  },
  {
    id: 4,
    name: 'PII Scraping on providers_private',
    collection: 'providers_private/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { actor: 'non_owner_non_admin' },
  },
  {
    id: 5,
    name: 'Bank Receipt Image Unauthorized Access',
    collection: 'receipt_images/victim_uid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { actor: 'non_owner_non_admin' },
  },
  {
    id: 6,
    name: 'Unverified Admin Email Spoof',
    collection: 'providers_public/{uid}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { email_verified: false, status: 'approved' },
  },
  {
    id: 7,
    name: 'Path Variable ID Poisoning (>128 chars)',
    collection: 'service_requests/' + 'a'.repeat(150),
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { idLength: 150 },
  },
  {
    id: 8,
    name: 'Oversized Bio / Receipt Resource Exhaustion',
    collection: 'providers_public/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { bioLength: 5000 },
  },
  {
    id: 9,
    name: 'Backdated Timestamp Forgery',
    collection: 'service_requests/{reqId}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Unapproved Provider Responding to Citizen Request',
    collection: 'service_requests/{reqId}/responses/{uid}',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { providerStatus: 'pending' },
  },
  {
    id: 11,
    name: 'Terminal State Modification on Completed Request',
    collection: 'service_requests/{reqId}',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { existingStatus: 'completed', newStatus: 'open' },
  },
  {
    id: 12,
    name: 'Blanket List Query Without Approved Status',
    collection: 'providers_public',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payloadSummary: { queryFilter: 'none' },
  },
];
