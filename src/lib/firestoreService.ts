import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  increment,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  type CategoryId,
  getCategoryLabel,
  type ImageKey,
  type ListingType,
  type PlanId,
  type PropertyType,
  type ProviderStatus,
  type RequestStatus,
  type RequestUrgency,
  VALIDATION_LIMITS,
} from './jordanData';

export interface ProviderPublicDoc {
  id: string;
  uid: string;
  displayName: string;
  categoryId: CategoryId;
  categoryLabel: string;
  governorate: string;
  areas: string;
  yearsExperience: number;
  bio: string;
  planId: PlanId;
  status: ProviderStatus;
  verifiedBadge: boolean;
  completedJobs: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ProviderPrivateDoc {
  id: string;
  uid: string;
  email: string;
  phone: string;
  voucherCode: string;
  bankName: string;
  transferAmountJod: number;
  hasReceiptImage: boolean;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ReceiptImageDoc {
  id: string;
  uid: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  imageDataUrl: string;
}

export interface ServiceRequestDoc {
  id: string;
  citizenUid: string;
  citizenDisplayName: string;
  categoryId: CategoryId;
  categoryLabel: string;
  governorate: string;
  area: string;
  title: string;
  description: string;
  urgency: RequestUrgency;
  budgetHint: string;
  status: RequestStatus;
  responsesCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RequestContactDoc {
  id: string;
  citizenUid: string;
  phone: string;
  email: string;
}

export interface RequestResponseDoc {
  id: string;
  requestId: string;
  providerUid: string;
  providerName: string;
  providerPhone: string;
  estimatedPriceJod: number;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: Timestamp;
}

export interface PropertyDoc {
  id: string;
  ownerUid: string;
  title: string;
  propertyType: PropertyType;
  listingType: ListingType;
  governorate: string;
  area: string;
  priceJod: number;
  areaSqm: number;
  bedrooms: number;
  bathrooms: number;
  description: string;
  imageKey: ImageKey;
  status: 'pending' | 'approved' | 'sold';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PropertyContactDoc {
  id: string;
  ownerUid: string;
  phone: string;
  brokerName: string;
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function fetchApprovedProviders(categoryFilter?: CategoryId | 'all'): Promise<ProviderPublicDoc[]> {
  const path = 'providers_public';
  try {
    const constraints = [
      where('status', '==', 'approved'),
      ...(categoryFilter && categoryFilter !== 'all' ? [where('categoryId', '==', categoryFilter)] : []),
      limit(60),
    ];
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProviderPublicDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyProviderRecord(uid: string): Promise<{
  publicProfile: ProviderPublicDoc | null;
  privateProfile: ProviderPrivateDoc | null;
}> {
  try {
    const pubSnap = await getDoc(doc(db, 'providers_public', uid));
    const privSnap = await getDoc(doc(db, 'providers_private', uid));
    return {
      publicProfile: pubSnap.exists()
        ? ({ id: pubSnap.id, ...(pubSnap.data() as Omit<ProviderPublicDoc, 'id'>) })
        : null,
      privateProfile: privSnap.exists()
        ? ({ id: privSnap.id, ...(privSnap.data() as Omit<ProviderPrivateDoc, 'id'>) })
        : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `providers_public/${uid}`);
  }
}

export interface ProviderRegistrationInput {
  displayName: string;
  email: string;
  phone: string;
  categoryId: CategoryId;
  governorate: string;
  areas: string;
  yearsExperience: number;
  bio: string;
  planId: PlanId;
  voucherCode: string;
  bankName: string;
  transferAmountJod: number;
  receiptDataUrl: string;
  receiptMimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

export async function registerProviderWithReceipt(input: ProviderRegistrationInput): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يرجى تسجيل الدخول عبر حساب جوجل أولاً.');

  const cleanEmail = input.email.trim();
  if (!VALIDATION_LIMITS.EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('البريد الإلكتروني إجباري ويجب أن يكون بصيغة صحيحة.');
  }

  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'providers_public', uid), {
    uid,
    displayName: input.displayName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    categoryId: input.categoryId,
    categoryLabel: getCategoryLabel(input.categoryId),
    governorate: input.governorate.trim().slice(0, 40),
    areas: input.areas.trim().slice(0, VALIDATION_LIMITS.AREAS_MAX),
    yearsExperience: Math.max(0, Math.min(70, Math.round(input.yearsExperience))),
    bio: input.bio.trim().slice(0, VALIDATION_LIMITS.BIO_MAX),
    planId: input.planId,
    status: 'pending',
    verifiedBadge: false,
    completedJobs: 0,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'providers_private', uid), {
    uid,
    email: cleanEmail.slice(0, VALIDATION_LIMITS.EMAIL_MAX),
    phone: input.phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
    voucherCode: input.voucherCode.trim().slice(0, VALIDATION_LIMITS.VOUCHER_MAX),
    bankName: input.bankName.trim().slice(0, 64),
    transferAmountJod: Math.max(1, Math.min(10000, Number(input.transferAmountJod))),
    hasReceiptImage: Boolean(input.receiptDataUrl),
    adminNote: '',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'receipt_images', uid), {
    uid,
    mimeType: input.receiptMimeType,
    imageDataUrl: input.receiptDataUrl.slice(0, VALIDATION_LIMITS.RECEIPT_DATA_URL_MAX),
    uploadedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `providers_public/${uid}`);
  }
}

export interface ServiceRequestInput {
  citizenDisplayName: string;
  phone: string;
  email: string;
  categoryId: CategoryId;
  governorate: string;
  area: string;
  title: string;
  description: string;
  urgency: RequestUrgency;
  budgetHint: string;
}

export async function submitServiceRequest(input: ServiceRequestInput): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يرجى تسجيل الدخول لإرسال طلب الخدمة.');

  const reqId = makeDocId('req');
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'service_requests', reqId), {
    citizenUid: uid,
    citizenDisplayName: input.citizenDisplayName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    categoryId: input.categoryId,
    categoryLabel: getCategoryLabel(input.categoryId),
    governorate: input.governorate.trim().slice(0, 40),
    area: input.area.trim().slice(0, VALIDATION_LIMITS.AREA_MAX),
    title: input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
    description: input.description.trim().slice(0, VALIDATION_LIMITS.DESC_MAX),
    urgency: input.urgency,
    budgetHint: input.budgetHint.trim().slice(0, 60),
    status: 'open',
    responsesCount: 0,
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'request_contacts', reqId), {
    citizenUid: uid,
    phone: input.phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
    email: (input.email || auth.currentUser?.email || '').trim().slice(0, VALIDATION_LIMITS.EMAIL_MAX),
    createdAt: now,
  });

  try {
    await batch.commit();
    return reqId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `service_requests/${reqId}`);
  }
}

export async function fetchOpenRequests(categoryFilter?: CategoryId | 'all'): Promise<ServiceRequestDoc[]> {
  const path = 'service_requests';
  try {
    const constraints = [
      where('status', '==', 'open'),
      ...(categoryFilter && categoryFilter !== 'all' ? [where('categoryId', '==', categoryFilter)] : []),
      orderBy('createdAt', 'desc'),
      limit(50),
    ];
    const snap = await getDocs(query(collection(db, path), ...constraints));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequestDoc, 'id'>) }));
  } catch (error) {
    // Fallback without orderBy if composite index isn't built yet
    try {
      const fallbackConstraints = [
        where('status', '==', 'open'),
        ...(categoryFilter && categoryFilter !== 'all' ? [where('categoryId', '==', categoryFilter)] : []),
        limit(50),
      ];
      const snap = await getDocs(query(collection(db, path), ...fallbackConstraints));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequestDoc, 'id'>) }));
    } catch (innerError) {
      handleFirestoreError(innerError, OperationType.LIST, path);
    }
  }
}

export async function fetchMyRequests(uid: string): Promise<ServiceRequestDoc[]> {
  const path = 'service_requests';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('citizenUid', '==', uid), limit(30))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ServiceRequestDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRequestContact(requestId: string): Promise<RequestContactDoc | null> {
  const path = `request_contacts/${requestId}`;
  try {
    const snap = await getDoc(doc(db, 'request_contacts', requestId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<RequestContactDoc, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchRequestResponses(requestId: string): Promise<RequestResponseDoc[]> {
  const path = `service_requests/${requestId}/responses`;
  try {
    const snap = await getDocs(query(collection(db, 'service_requests', requestId, 'responses'), limit(30)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RequestResponseDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitProviderResponse(input: {
  requestId: string;
  providerName: string;
  providerPhone: string;
  estimatedPriceJod: number;
  message: string;
}): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يرجى تسجيل الدخول أولاً.');

  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'service_requests', input.requestId, 'responses', uid), {
    requestId: input.requestId,
    providerUid: uid,
    providerName: input.providerName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    providerPhone: input.providerPhone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
    estimatedPriceJod: Math.max(0, Math.min(1000000, Number(input.estimatedPriceJod))),
    message: input.message.trim().slice(0, 500),
    status: 'pending',
    createdAt: now,
  });

  batch.update(doc(db, 'service_requests', input.requestId), {
    responsesCount: increment(1),
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `service_requests/${input.requestId}/responses/${uid}`);
  }
}

export async function updateResponseStatus(
  requestId: string,
  providerId: string,
  status: 'accepted' | 'declined'
): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'service_requests', requestId, 'responses', providerId), { status });
  if (status === 'accepted') {
    batch.update(doc(db, 'service_requests', requestId), {
      status: 'in_progress',
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `service_requests/${requestId}/responses/${providerId}`);
  }
}

export async function fetchApprovedProperties(): Promise<PropertyDoc[]> {
  const path = 'properties';
  try {
    const snap = await getDocs(
      query(collection(db, path), where('status', '==', 'approved'), limit(40))
    );
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchPropertyContact(propertyId: string): Promise<PropertyContactDoc | null> {
  const path = `property_contacts/${propertyId}`;
  try {
    const snap = await getDoc(doc(db, 'property_contacts', propertyId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<PropertyContactDoc, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createPropertyListing(input: {
  title: string;
  propertyType: PropertyType;
  listingType: ListingType;
  governorate: string;
  area: string;
  priceJod: number;
  areaSqm: number;
  bedrooms: number;
  bathrooms: number;
  description: string;
  imageKey: ImageKey;
  phone: string;
  brokerName: string;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يرجى تسجيل الدخول لإضافة عقار.');

  const propId = makeDocId('prop');
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.set(doc(db, 'properties', propId), {
    ownerUid: uid,
    title: input.title.trim().slice(0, VALIDATION_LIMITS.TITLE_MAX),
    propertyType: input.propertyType,
    listingType: input.listingType,
    governorate: input.governorate.trim().slice(0, 40),
    area: input.area.trim().slice(0, VALIDATION_LIMITS.AREA_MAX),
    priceJod: Math.max(1, Math.min(50000000, Number(input.priceJod))),
    areaSqm: Math.max(1, Math.min(1000000, Number(input.areaSqm))),
    bedrooms: Math.max(0, Math.min(50, Math.round(input.bedrooms))),
    bathrooms: Math.max(0, Math.min(50, Math.round(input.bathrooms))),
    description: input.description.trim().slice(0, VALIDATION_LIMITS.DESC_MAX),
    imageKey: input.imageKey,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(doc(db, 'property_contacts', propId), {
    ownerUid: uid,
    phone: input.phone.trim().slice(0, VALIDATION_LIMITS.PHONE_MAX),
    brokerName: input.brokerName.trim().slice(0, VALIDATION_LIMITS.DISPLAY_NAME_MAX),
    createdAt: now,
  });

  try {
    await batch.commit();
    return propId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `properties/${propId}`);
  }
}

// Admin operations
export async function adminFetchAllProviders(): Promise<{
  publicList: ProviderPublicDoc[];
  privateMap: Record<string, ProviderPrivateDoc>;
}> {
  try {
    const [pubSnap, privSnap] = await Promise.all([
      getDocs(query(collection(db, 'providers_public'), limit(100))),
      getDocs(query(collection(db, 'providers_private'), limit(100))),
    ]);
    const publicList = pubSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<ProviderPublicDoc, 'id'>),
    }));
    const privateMap: Record<string, ProviderPrivateDoc> = {};
    for (const d of privSnap.docs) {
      privateMap[d.id] = { id: d.id, ...(d.data() as Omit<ProviderPrivateDoc, 'id'>) };
    }
    return { publicList, privateMap };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'providers_public');
  }
}

export async function adminFetchReceiptImage(providerId: string): Promise<ReceiptImageDoc | null> {
  const path = `receipt_images/${providerId}`;
  try {
    const snap = await getDoc(doc(db, 'receipt_images', providerId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<ReceiptImageDoc, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminReviewProvider(
  providerId: string,
  decision: 'approved' | 'rejected' | 'suspended',
  adminNote: string
): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  batch.update(doc(db, 'providers_public', providerId), {
    status: decision,
    verifiedBadge: decision === 'approved',
    updatedAt: now,
  });

  const privRef = doc(db, 'providers_private', providerId);
  const privSnap = await getDoc(privRef);
  if (privSnap.exists()) {
    batch.update(privRef, {
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `providers_public/${providerId}`);
  }
}

export async function adminFetchAllProperties(): Promise<PropertyDoc[]> {
  try {
    const snap = await getDocs(query(collection(db, 'properties'), limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PropertyDoc, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'properties');
  }
}

export async function adminUpdatePropertyStatus(
  propertyId: string,
  status: 'approved' | 'pending' | 'sold'
): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'properties', propertyId), {
      status,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `properties/${propertyId}`);
  }
}

export async function checkSeedStatus(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'app_meta', 'seed_status'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch {
    return false;
  }
}

export async function adminSeedJordanShowcase(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('يجب توثيق جلسة الأدمن أولاً.');

  const already = await checkSeedStatus();
  if (already) return;

  const batch = writeBatch(db);
  const now = serverTimestamp();

  const demoProviders: Array<{
    id: string;
    displayName: string;
    categoryId: CategoryId;
    governorate: string;
    areas: string;
    yearsExperience: number;
    bio: string;
    planId: PlanId;
    completedJobs: number;
  }> = [
    {
      id: 'seed_prov_plumber_1',
      displayName: 'مؤسسة القواسمي للسباكة والتدفئة',
      categoryId: 'plumbing',
      governorate: 'عمّان',
      areas: 'دابوق، خلدا، عبدون، الشميساني',
      yearsExperience: 14,
      bio: 'تأسيس وتمديد شبكات المياه والصرف الصحي للفلل والشقق، كشف تسربات بالأجهزة الحرارية، وصيانة البويلرات والسخانات الشمسية.',
      planId: 'office_pro',
      completedJobs: 142,
    },
    {
      id: 'seed_prov_elec_1',
      displayName: 'أحمد العتيبي للكهرباء والطاقة الشمسية',
      categoryId: 'electrical',
      governorate: 'إربد',
      areas: 'شارع الجامعة، الحي الشرقي، الحصن',
      yearsExperience: 11,
      bio: 'تأسيس كهرباء المنازل الذكية، لوحات التوزيع ثلاثية الفاز، وتركيب أنظمة الطاقة الشمسية المعتمدة.',
      planId: 'monthly_craft',
      completedJobs: 96,
    },
    {
      id: 'seed_prov_eng_1',
      displayName: 'مكتب عمان المعماري للاستشارات الهندسية',
      categoryId: 'engineering',
      governorate: 'عمّان',
      areas: 'تلاع العلي، الصويفية، الجبيهة',
      yearsExperience: 18,
      bio: 'تصميم معماري وإنشائي، استخراج تراخيص الأبنية وأذونات الأشغال، وإفراز الأراضي في أمانة عمان.',
      planId: 'annual_gold',
      completedJobs: 215,
    },
    {
      id: 'seed_prov_broker_1',
      displayName: 'الرواد للوساطة والتطوير العقاري',
      categoryId: 'brokerage',
      governorate: 'العقبة',
      areas: 'الشاطئ الجنوبي، المنطقة السكنية، العاشرة',
      yearsExperience: 12,
      bio: 'تسويق وبيع الشقق الفندقية والأراضي الاستثمارية في العقبة وعمّان مع إدارة عقود الإيجار.',
      planId: 'office_pro',
      completedJobs: 88,
    },
  ];

  for (const p of demoProviders) {
    batch.set(doc(db, 'providers_public', p.id), {
      uid: p.id,
      displayName: p.displayName,
      categoryId: p.categoryId,
      categoryLabel: getCategoryLabel(p.categoryId),
      governorate: p.governorate,
      areas: p.areas,
      yearsExperience: p.yearsExperience,
      bio: p.bio,
      planId: p.planId,
      status: 'approved',
      verifiedBadge: true,
      completedJobs: p.completedJobs,
      createdAt: now,
      updatedAt: now,
    });
  }

  const demoRequests: Array<{
    id: string;
    citizenDisplayName: string;
    categoryId: CategoryId;
    governorate: string;
    area: string;
    title: string;
    description: string;
    urgency: RequestUrgency;
    budgetHint: string;
  }> = [
    {
      id: 'seed_req_1',
      citizenDisplayName: 'خالد المجالي',
      categoryId: 'plumbing',
      governorate: 'عمّان',
      area: 'خلدا',
      title: 'كشف تسريب مياه وتبديل خط رئيسي لشقة',
      description: 'يوجد هبوط في ضغط المياه واشتباه بتسريب تحت بلاط الحمام الرئيسي، نحتاج فحص حراري وإصلاح فوري مع كفالة.',
      urgency: 'urgent',
      budgetHint: '٦٠ - ١٢٠ د.أ',
    },
    {
      id: 'seed_req_2',
      citizenDisplayName: 'سارة حداد',
      categoryId: 'painting',
      governorate: 'عمّان',
      area: 'عبدون',
      title: 'دهان أملشن كامل لشقة مساحة ٢٤٠ متر',
      description: 'دهان جدران وسقف مع معالجة رطوبة بسيطة في غرفة المعيشة باستخدام دهان ممتاز خالٍ من الرائحة.',
      urgency: 'this_week',
      budgetHint: '٤٥٠ - ٦٠٠ د.أ',
    },
    {
      id: 'seed_req_3',
      citizenDisplayName: 'محمد الطراونة',
      categoryId: 'engineering',
      governorate: 'مادبا',
      area: 'وسط المدينة',
      title: 'مخططات ترخيص بناء فيلا سكنية طابقين',
      description: 'قطعة أرض بمساحة ٦٥٠ متر، مطلوب تصميم معماري وإنشائي حديث مع متابعة رخصة البناء.',
      urgency: 'scheduled',
      budgetHint: 'حسب التسعيرة الهندسية',
    },
  ];

  for (const r of demoRequests) {
    batch.set(doc(db, 'service_requests', r.id), {
      citizenUid: uid,
      citizenDisplayName: r.citizenDisplayName,
      categoryId: r.categoryId,
      categoryLabel: getCategoryLabel(r.categoryId),
      governorate: r.governorate,
      area: r.area,
      title: r.title,
      description: r.description,
      urgency: r.urgency,
      budgetHint: r.budgetHint,
      status: 'open',
      responsesCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  const demoProperties: Array<{
    id: string;
    title: string;
    propertyType: PropertyType;
    listingType: ListingType;
    governorate: string;
    area: string;
    priceJod: number;
    areaSqm: number;
    bedrooms: number;
    bathrooms: number;
    description: string;
    imageKey: ImageKey;
  }> = [
    {
      id: 'seed_prop_1',
      title: 'فيلا حجرية مستقلة بتصميم معماري حديث مع مسبح',
      propertyType: 'villa',
      listingType: 'sale',
      governorate: 'عمّان',
      area: 'عبدون الشمالي',
      priceJod: 685000,
      areaSqm: 580,
      bedrooms: 5,
      bathrooms: 6,
      description: 'فيلا فاخرة مبنية من حجر عمان الأبيض النخب الأول، تشمل تدفئة تحت البلاط، زجاج دبل جلاس، وحديقة مطلة.',
      imageKey: 'abdoun_villa',
    },
    {
      id: 'seed_prop_2',
      title: 'شقة أرضية فاخرة مع ترس وحديقة خاصة',
      propertyType: 'apartment',
      listingType: 'sale',
      governorate: 'عمّان',
      area: 'دابوق',
      priceJod: 215000,
      areaSqm: 235,
      bedrooms: 4,
      bathrooms: 4,
      description: 'تشطيب سوبر ديلوكس بأرضيات رخام ترافرتين وخشب جوز طبيعي، قريبة من الخدمات الرئيسية.',
      imageKey: 'interior_craft',
    },
  ];

  for (const prop of demoProperties) {
    batch.set(doc(db, 'properties', prop.id), {
      ownerUid: uid,
      title: prop.title,
      propertyType: prop.propertyType,
      listingType: prop.listingType,
      governorate: prop.governorate,
      area: prop.area,
      priceJod: prop.priceJod,
      areaSqm: prop.areaSqm,
      bedrooms: prop.bedrooms,
      bathrooms: prop.bathrooms,
      description: prop.description,
      imageKey: prop.imageKey,
      status: 'approved',
      createdAt: now,
      updatedAt: now,
    });
  }

  batch.set(doc(db, 'app_meta', 'seed_status'), {
    seeded: true,
    seededAt: now,
    seededBy: uid,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'app_meta/seed_status');
  }
}
