# Security Specification & Threat Model — DiyarJO (ديار الأردن)

## 1. Data Invariants
1. **Self-Approval Ban**: A provider creating `providers_public/{uid}` MUST set `status == 'pending'`, `verifiedBadge == false`, and `completedJobs == 0`. Only an Admin may transition `status` to `'approved'`, `'rejected'`, or `'suspended'`.
2. **PII Isolation**: Provider emails, phone numbers, bank voucher references, and receipt images are stored strictly in `providers_private/{providerId}` and `receipt_images/{providerId}`, readable only by the owning user or an Admin. Citizen phone/email for job requests are stored in `request_contacts/{requestId}`, readable only by the citizen owner, Admin, or an approved provider.
3. **Mandatory Email Verification**: All user-initiated writes require `request.auth != null && request.auth.token.email_verified == true`.
4. **Master Gate on Subcollections**: `service_requests/{requestId}/responses/{providerId}` requires the parent `service_requests/{requestId}` document to exist, and only an approved provider (`providers_public/{uid}.status == 'approved'`) may submit a response.
5. **Immutable Audit & Ownership Fields**: `uid`, `citizenUid`, `ownerUid`, and `createdAt` cannot be modified after creation, and timestamps must match `request.time`.
6. **Strict Schema Enforcement**: Every collection checks `keys().hasAll(...)` and `keys().hasOnly(...)` inside dedicated `isValid*()` helpers on both `create` and `update`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Approval Injection**: Provider creates `providers_public/{uid}` with `status: "approved"`, `verifiedBadge: true`. -> Must return `PERMISSION_DENIED`.
2. **Ghost Field Shadow Write**: Provider creates `providers_public/{uid}` with extra field `isAdmin: true` or `priorityRank: 99`. -> Must return `PERMISSION_DENIED`.
3. **Cross-User Spoofing**: User A attempts to create `providers_public/userB` with `uid: "userB"`. -> Must return `PERMISSION_DENIED`.
4. **PII Scraping (`providers_private`)**: Non-admin User A calls `get` or `list` on `providers_private/userB`. -> Must return `PERMISSION_DENIED`.
5. **Receipt Image Theft (`receipt_images`)**: Non-admin User A reads `receipt_images/userB`. -> Must return `PERMISSION_DENIED`.
6. **Unverified Email Spoofing**: Token has `email: "aqaralqawasmi@gmail.com"` with `email_verified: false`. -> Admin checks must return `PERMISSION_DENIED`.
7. **ID Poisoning**: Document ID contains 200+ characters or `/` or `$` characters. -> `isValidId()` must return `PERMISSION_DENIED`.
8. **Payload Exhaustion ("Denial of Wallet")**: Provider submits a 50KB `bio` string or 2MB `imageDataUrl`. -> Size checks must return `PERMISSION_DENIED`.
9. **Timestamp Forgery**: Client creates `service_requests` with backdated `createdAt` not equal to `request.time`. -> Must return `PERMISSION_DENIED`.
10. **Unapproved Provider Response**: Pending or unverified user attempts to create `service_requests/{reqId}/responses/{uid}`. -> `isApprovedProvider()` check must return `PERMISSION_DENIED`.
11. **Terminal State Tampering**: Citizen attempts to reopen a `completed` service request without Admin override, or provider updates `status` of another user's response. -> Must return `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Unauthenticated user calls `list` on `providers_public` without `where('status', '==', 'approved')` or tries to list `providers_private`. -> Must return `PERMISSION_DENIED`.
