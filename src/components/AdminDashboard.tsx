import React, { useCallback, useEffect, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { Check, Eye, Lock, ShieldCheck, X } from 'lucide-react';
import { ADMIN_EMAIL, auth, googleProvider } from '../lib/firebase';
import {
  adminFetchAllProperties,
  adminFetchAllProviders,
  adminFetchReceiptImage,
  adminReviewProvider,
  adminSeedJordanShowcase,
  adminUpdatePropertyStatus,
  checkSeedStatus,
  type PropertyDoc,
  type ProviderPrivateDoc,
  type ProviderPublicDoc,
  type ReceiptImageDoc,
} from '../lib/firestoreService';

interface AdminDashboardProps {
  user: User | null;
  onRefreshPublicData: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onRefreshPublicData,
}) => {
  // Server-verified Bearer token kept strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminClaimed, setAdminClaimed] = useState<boolean | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  const [providers, setProviders] = useState<ProviderPublicDoc[]>([]);
  const [privateMap, setPrivateMap] = useState<Record<string, ProviderPrivateDoc>>({});
  const [properties, setProperties] = useState<PropertyDoc[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [seeded, setSeeded] = useState(false);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [receiptDoc, setReceiptDoc] = useState<ReceiptImageDoc | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);
  const [adminNote, setAdminNote] = useState('');
  const [actionBusy, setActionBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const isFirebaseAdmin = Boolean(
    user && user.email === ADMIN_EMAIL && user.emailVerified
  );

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok) {
          const data = (await res.json()) as { claimed?: boolean };
          setAdminClaimed(Boolean(data.claimed));
          return;
        }
      } catch {
        // ignore status probe failure
      }
      setAdminClaimed(false);
    })();
  }, []);

  const loadAdminRecords = useCallback(async () => {
    if (!adminToken || !isFirebaseAdmin) return;
    setDataLoading(true);
    try {
      const [{ publicList, privateMap: pMap }, propsList, isSeeded] = await Promise.all([
        adminFetchAllProviders(),
        adminFetchAllProperties(),
        checkSeedStatus(),
      ]);
      setProviders(publicList);
      setPrivateMap(pMap);
      setProperties(propsList);
      setSeeded(isSeeded);
    } finally {
      setDataLoading(false);
    }
  }, [adminToken, isFirebaseAdmin]);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = adminClaimed ? '/api/admin/login' : '/api/admin/bootstrap';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'تعذر التحقق من بيانات الإدارة.');
        return;
      }
      setAdminToken(data.token);
      setAdminClaimed(true);
      setPassword('');
    } catch {
      setAuthError('حدث خطأ في الاتصال بالخادم.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleAdminSignIn = async () => {
    setGoogleAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.email !== ADMIN_EMAIL) {
        setGoogleAuthError(
          `تم تسجيل الدخول بالحساب ${result.user.email}، بينما حساب الإدارة المعتمد في القواعد هو ${ADMIN_EMAIL}.`
        );
      }
    } catch (err) {
      setGoogleAuthError(
        err instanceof Error ? err.message : 'تعذر إتمام تسجيل الدخول عبر Google.'
      );
    }
  };

  const handleInspect = async (providerId: string) => {
    setInspectId(providerId);
    setAdminNote(privateMap[providerId]?.adminNote || '');
    setReceiptDoc(null);
    setReceiptLoading(true);
    try {
      const rec = await adminFetchReceiptImage(providerId);
      setReceiptDoc(rec);
    } finally {
      setReceiptLoading(false);
    }
  };

  const handleDecision = async (decision: 'approved' | 'rejected' | 'suspended') => {
    if (!inspectId) return;
    setActionBusy(true);
    try {
      await adminReviewProvider(inspectId, decision, adminNote);
      setInspectId(null);
      await loadAdminRecords();
      onRefreshPublicData();
    } finally {
      setActionBusy(false);
    }
  };

  const handleSeed = async () => {
    setActionBusy(true);
    try {
      await adminSeedJordanShowcase();
      await loadAdminRecords();
      onRefreshPublicData();
    } finally {
      setActionBusy(false);
    }
  };

  const handlePropertyDecision = async (propId: string, status: 'approved' | 'pending' | 'sold') => {
    setActionBusy(true);
    try {
      await adminUpdatePropertyStatus(propId, status);
      await loadAdminRecords();
      onRefreshPublicData();
    } finally {
      setActionBusy(false);
    }
  };

  const filteredProviders = providers.filter(
    (p) => statusFilter === 'all' || p.status === statusFilter
  );

  const inspectedProvider = inspectId ? providers.find((p) => p.id === inspectId) : null;
  const inspectedPrivate = inspectId ? privateMap[inspectId] : null;

  return (
    <section id="admin-section" className="scroll-mt-20 max-w-[1360px] mx-auto px-4 sm:px-8 py-14">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-emerald-800 mb-2">
            إدارة المنصة وتدقيق القسائم البنكية
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            لوحة تحكم الإدارة والموافقة على المشتركين
          </h2>
        </div>

        {adminToken && (
          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            تسجيل خروج الإدارة
          </button>
        )}
      </div>

      {!adminToken ? (
        <div className="max-w-md bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-3">
            <Lock className="w-5 h-5 text-emerald-900" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              {adminClaimed === null
                ? 'جارٍ فحص حالة الإدارة...'
                : adminClaimed
                  ? 'تسجيل دخول الإدارة'
                  : 'اعتماد بيانات الإدارة لأول تشغيل'}
            </h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed mb-5">
            {adminClaimed === false
              ? 'أدخل اسم المستخدم وكلمة المرور لاعتمادها وحفظها بشكل مشفر على الخادم (مثلاً admin / admin).'
              : 'أدخل اسم المستخدم وكلمة المرور للوصول إلى مراجعة قسائم المشتركين وإيصالات التحويل البنكي.'}
          </p>

          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {authError}
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                اسم المستخدم
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                كلمة المرور
              </label>
              <input
                type="password"
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>
            <button
              type="submit"
              disabled={authLoading || adminClaimed === null}
              className="w-full py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {authLoading
                ? 'جارٍ التحقق...'
                : adminClaimed
                  ? 'دخول لوحة الإدارة'
                  : 'اعتماد البيانات والدخول'}
            </button>
          </form>
        </div>
      ) : !isFirebaseAdmin ? (
        <div className="max-w-xl bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-900" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              ربط جلسة قاعدة البيانات السحابية للأدمن
            </h3>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            تم التحقق من دخول الإدارة. لقراءة صور الإيصالات البنكية وتنفيذ الموافقات مباشرة على قاعدة البيانات السحابية المحمية، يرجى تأكيد حساب جوجل المعتمد للإدارة (<span className="font-mono-nums">{ADMIN_EMAIL}</span>).
          </p>
          {googleAuthError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {googleAuthError}
            </div>
          )}
          <button
            type="button"
            onClick={() => void handleGoogleAdminSignIn()}
            className="px-5 py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
          >
            {user ? 'تبديل / توثيق حساب Google المعتمد' : 'توثيق جلسة الإدارة عبر Google'}
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Admin Controls & Seed Bar */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { id: 'all', label: `الكل (${providers.length})` },
                {
                  id: 'pending',
                  label: `بانتظار الموافقة (${providers.filter((p) => p.status === 'pending').length})`,
                },
                {
                  id: 'approved',
                  label: `معتمد (${providers.filter((p) => p.status === 'approved').length})`,
                },
                {
                  id: 'rejected',
                  label: `مرفوض (${providers.filter((p) => p.status === 'rejected').length})`,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setStatusFilter(t.id as typeof statusFilter)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    statusFilter === t.id
                      ? 'bg-emerald-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {!seeded && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleSeed()}
                className="px-4 py-2 border border-emerald-900 text-emerald-900 text-xs font-semibold rounded-lg hover:bg-emerald-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                تهيئة بيانات عرض أردنية أولية
              </button>
            )}
          </div>

          {/* Providers Review Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900">
                طلبات اشتراك الحرفيين والشركات وقسائم التحويل البنكي
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {filteredProviders.length} سجل
              </span>
            </div>

            {dataLoading ? (
              <div className="p-8 text-center text-sm text-slate-500">جارٍ تحميل السجلات...</div>
            ) : filteredProviders.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                لا توجد طلبات اشتراك في هذا التبويب حالياً.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-right border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                      <th className="py-3 px-4 font-semibold">المشترك والتخصص</th>
                      <th className="py-3 px-4 font-semibold">البريد الإلكتروني</th>
                      <th className="py-3 px-4 font-semibold">القسيمة والبنك</th>
                      <th className="py-3 px-4 font-semibold">الحالة</th>
                      <th className="py-3 px-4 font-semibold">الإجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredProviders.map((prov) => {
                      const priv = privateMap[prov.id];
                      return (
                        <tr key={prov.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-900">{prov.displayName}</p>
                            <p className="text-xs text-slate-500">
                              {prov.categoryLabel} · {prov.governorate}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-700" dir="ltr">
                            <div className="text-right">
                              <p>{priv?.email || 'حساب مهيأ'}</p>
                              <p className="font-mono-nums text-slate-500">{priv?.phone || '—'}</p>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs">
                            <p className="font-mono-nums font-semibold text-slate-900">
                              {priv?.voucherCode || '—'}
                            </p>
                            <p className="text-slate-500">
                              {priv?.bankName || '—'} ·{' '}
                              {priv ? `${priv.transferAmountJod} د.أ` : ''}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold">
                            {prov.status === 'approved' ? (
                              <span className="text-emerald-800">معتمد ومفعل</span>
                            ) : prov.status === 'rejected' ? (
                              <span className="text-red-700">مرفوض</span>
                            ) : prov.status === 'suspended' ? (
                              <span className="text-slate-600">موقوف</span>
                            ) : (
                              <span className="text-amber-700">بانتظار الموافقة</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => void handleInspect(prov.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>معاينة الإيصال والقرار</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Properties Moderation */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h3 className="font-display text-base font-bold text-slate-900">
                مراجعة العقارات المدرجة ({properties.length})
              </h3>
            </div>
            {properties.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">لا توجد عقارات مدرجة.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {properties.map((prop) => (
                  <div
                    key={prop.id}
                    className="p-4 px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{prop.title}</p>
                      <p className="text-xs text-slate-500">
                        {prop.governorate} — {prop.area} ·{' '}
                        <span className="font-mono-nums">
                          {prop.priceJod.toLocaleString('en-US')} د.أ
                        </span>{' '}
                        · الحالة: {prop.status === 'approved' ? 'منشور' : prop.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {prop.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handlePropertyDecision(prop.id, 'approved')}
                          className="px-3 py-1.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
                        >
                          نشر العقار
                        </button>
                      )}
                      {prop.status === 'approved' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void handlePropertyDecision(prop.id, 'sold')}
                          className="px-3 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          تحديد كمباع
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inspect Bank Receipt & Approve Modal */}
      {inspectId && inspectedProvider && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 sm:p-8 space-y-5 my-8 relative">
            <button
              type="button"
              onClick={() => setInspectId(null)}
              className="absolute left-5 top-5 p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <p className="text-xs font-semibold text-emerald-800 mb-1">
                تدقيق طلب الاشتراك والقسيمة البنكية
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {inspectedProvider.displayName}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {inspectedProvider.categoryLabel} · {inspectedProvider.governorate} —{' '}
                {inspectedProvider.areas}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-500">البريد الإلكتروني:</span>{' '}
                <span className="font-semibold text-slate-900">
                  {inspectedPrivate?.email || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">الهاتف:</span>{' '}
                <span className="font-mono-nums font-semibold text-slate-900" dir="ltr">
                  {inspectedPrivate?.phone || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">القسيمة / المرجع:</span>{' '}
                <span className="font-mono-nums font-semibold text-slate-900">
                  {inspectedPrivate?.voucherCode || '—'}
                </span>
              </div>
              <div>
                <span className="text-slate-500">البنك والمبلغ:</span>{' '}
                <span className="font-semibold text-slate-900">
                  {inspectedPrivate?.bankName || '—'} ·{' '}
                  {inspectedPrivate?.transferAmountJod ?? '—'} د.أ
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                صورة إيصال التحويل البنكي المرفقة:
              </p>
              {receiptLoading ? (
                <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />
              ) : receiptDoc?.imageDataUrl ? (
                <img
                  src={receiptDoc.imageDataUrl}
                  alt="صورة إيصال التحويل البنكي"
                  referrerPolicy="no-referrer"
                  className="max-h-72 w-full object-contain bg-slate-100 rounded-xl border border-slate-200"
                />
              ) : (
                <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-center">
                  لا توجد صورة إيصال مرفقة لهذا السجل.
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                ملاحظة الإدارة (تظهر للمشترك عند الرفض أو التعديل)
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="مثال: تم التحقق من الحوالة وتفعيل الحساب"
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleDecision('rejected')}
                className="px-4 py-2.5 border border-red-300 text-red-700 text-xs font-semibold rounded-lg hover:bg-red-50 cursor-pointer"
              >
                رفض الطلب
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleDecision('approved')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>موافقة وتفعيل الحساب فوراً</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
