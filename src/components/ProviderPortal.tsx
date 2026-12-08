import React, { useEffect, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { CheckCircle2, Clock, FileCheck, Upload } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  BANK_CHANNELS,
  type CategoryId,
  compressImageToDataUrl,
  getPlanById,
  JORDAN_GOVERNORATES,
  type PlanId,
  SERVICE_CATEGORIES,
  SUBSCRIPTION_PLANS,
  VALIDATION_LIMITS,
} from '../lib/jordanData';
import {
  type ProviderPrivateDoc,
  type ProviderPublicDoc,
  registerProviderWithReceipt,
  type ServiceRequestDoc,
} from '../lib/firestoreService';

interface ProviderPortalProps {
  user: User | null;
  myProviderPublic: ProviderPublicDoc | null;
  myProviderPrivate: ProviderPrivateDoc | null;
  openRequests: ServiceRequestDoc[];
  onRegistrationComplete: () => void;
  onJumpToRequests: () => void;
}

export const ProviderPortal: React.FC<ProviderPortalProps> = ({
  user,
  myProviderPublic,
  myProviderPrivate,
  openRequests,
  onRegistrationComplete,
  onJumpToRequests,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [categoryId, setCategoryId] = useState<CategoryId>('plumbing');
  const [governorate, setGovernorate] = useState<string>('عمّان');
  const [areas, setAreas] = useState('');
  const [yearsExperience, setYearsExperience] = useState('5');
  const [bio, setBio] = useState('');
  const [planId, setPlanId] = useState<PlanId>('monthly_craft');
  const [bankName, setBankName] = useState<string>(BANK_CHANNELS[0].id);
  const [voucherCode, setVoucherCode] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState('');
  const [receiptMimeType, setReceiptMimeType] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      if (!email && user.email) setEmail(user.email);
      if (!displayName && user.displayName) setDisplayName(user.displayName);
    }
  }, [user, email, displayName]);

  const selectedPlan = getPlanById(planId);

  const matchingRequests = myProviderPublic
    ? openRequests.filter((r) => r.categoryId === myProviderPublic.categoryId)
    : [];

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file);
      setReceiptDataUrl(compressed.dataUrl);
      setReceiptMimeType(compressed.mimeType);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر معالجة صورة الإيصال.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!VALIDATION_LIMITS.EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('البريد الإلكتروني إجباري ويجب أن يكون صحيحاً.');
      return;
    }
    if (displayName.trim().length < VALIDATION_LIMITS.DISPLAY_NAME_MIN) {
      setErrorMsg('يرجى إدخال الاسم التجاري أو اسم الحرفي كاملاً.');
      return;
    }
    if (phone.trim().length < VALIDATION_LIMITS.PHONE_MIN) {
      setErrorMsg('يرجى إدخال رقم هاتف / واتساب أردني صحيح.');
      return;
    }
    if (bio.trim().length < VALIDATION_LIMITS.BIO_MIN) {
      setErrorMsg('يرجى كتابة نبذة عن خبرتك وشغلك (10 أحرف على الأقل).');
      return;
    }
    if (voucherCode.trim().length < 2) {
      setErrorMsg('يرجى إدخال رقم قسيمة أو مرجع التحويل البنكي.');
      return;
    }
    if (!receiptDataUrl) {
      setErrorMsg('يرجى إرفاق صورة إيصال/قسيمة التحويل البنكي ليتمكن الأدمن من مطابقتها والموافقة عليك.');
      return;
    }

    setSubmitting(true);
    try {
      if (!auth.currentUser) {
        await signInWithPopup(auth, googleProvider);
      }
      await registerProviderWithReceipt({
        displayName: displayName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        categoryId,
        governorate,
        areas: areas.trim() || governorate,
        yearsExperience: Number(yearsExperience) || 1,
        bio: bio.trim(),
        planId,
        voucherCode: voucherCode.trim(),
        bankName,
        transferAmountJod: selectedPlan.priceJod,
        receiptDataUrl,
        receiptMimeType,
      });

      setSuccessMsg(
        'تم تسجيل بياناتك وإرسال صورة قسيمة التحويل البنكي للإدارة بنجاح. ستصلك الموافقة فور التدقيق.'
      );
      onRegistrationComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال طلب الاشتراك.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="provider-section" className="scroll-mt-20 max-w-[1360px] mx-auto px-4 sm:px-8 py-14">
      <div className="mb-10">
        <p className="text-xs font-semibold text-emerald-800 mb-2">
          بوابة أصحاب المهن والشركات العقارية
        </p>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          سجّل مهنتك وارفق قسيمة التحويل البنكي لتصلك طلبات العمل
        </h2>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          كل مشترك (مواسرجي، كهربائي، مقاول، مهندس، وسيط عقاري) يعبّئ بيانات عمله وبريده الإلكتروني الإجباري ويرفق صورة الحوالة البنكية، وتقوم الإدارة بمراجعتها والموافقة الفورية عليها.
        </p>
      </div>

      {/* Existing Provider Status Card if registered */}
      {myProviderPublic && (
        <div className="mb-10 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <p className="text-xs text-slate-500 mb-1">
                ملف اشتراكك الحالي · {myProviderPublic.categoryLabel}
              </p>
              <h3 className="font-display text-xl font-bold text-slate-900">
                {myProviderPublic.displayName}
              </h3>
              {myProviderPrivate && (
                <p className="text-xs text-slate-600 mt-1">
                  البريد الموثق: {myProviderPrivate.email} · مرجع القسيمة:{' '}
                  <span className="font-mono-nums">{myProviderPrivate.voucherCode}</span>
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {myProviderPublic.status === 'approved' ? (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-lg text-sm font-semibold text-emerald-900">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>حساب معتمد ونشط</span>
                </div>
              ) : myProviderPublic.status === 'rejected' ? (
                <div className="px-4 py-2 bg-red-50 border border-red-200 rounded-lg text-sm font-semibold text-red-900">
                  مرفوض — {myProviderPrivate?.adminNote || 'يرجى مراجعة صورة الإيصال وإعادة الإرسال'}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-50 border border-amber-200 rounded-lg text-sm font-semibold text-amber-900">
                  <Clock className="w-4 h-4" />
                  <span>قيد مراجعة الإدارة للقسيمة والتحويل البنكي</span>
                </div>
              )}
            </div>
          </div>

          {myProviderPublic.status === 'approved' && (
            <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  طلبات المواطنين المتاحة حالياً في تخصصك ({myProviderPublic.categoryLabel}):{' '}
                  <span className="font-mono-nums text-emerald-900">
                    {matchingRequests.length} طلب مفتوح
                  </span>
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  يمكنك استعراض أرقام المواطنين وتقديم عروض الأسعار مباشرة من لوحة الطلبات.
                </p>
              </div>
              <button
                type="button"
                onClick={onJumpToRequests}
                className="px-5 py-2.5 bg-emerald-900 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                فتح صندوق طلبات تخصصي
              </button>
            </div>
          )}
        </div>
      )}

      {/* Registration & Bank Receipt Upload Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Plans & Bank Info Column */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              1. اختر باقة الاشتراك
            </h3>
            <div className="space-y-3">
              {SUBSCRIPTION_PLANS.map((plan) => {
                const selected = planId === plan.id;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => setPlanId(plan.id)}
                    className={`w-full text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-900 bg-emerald-50/50'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {plan.name}
                      </span>
                      <span className="font-mono-nums text-sm font-bold text-emerald-900">
                        {plan.priceJod} د.أ
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">{plan.durationLabel}</p>
                    <p className="text-xs text-slate-600">{plan.audience}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <h3 className="font-display text-lg font-bold text-slate-900">
              2. حسابات التحويل المعتمدة
            </h3>
            <p className="text-xs text-slate-600">
              حوّل قيمة الباقة ({selectedPlan.priceJod} دينار أردني) عبر إحدى القنوات التالية ثم أرفق صورة الإيصال:
            </p>
            <div className="divide-y divide-slate-100">
              {BANK_CHANNELS.map((ch) => (
                <div key={ch.id} className="py-2.5">
                  <p className="text-xs font-bold text-slate-900">{ch.label}</p>
                  <p className="text-xs text-slate-600 font-mono-nums mt-0.5" dir="ltr">
                    {ch.details}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Full Registration Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-xl font-bold text-slate-900">
                3. بيانات المشترك وقسيمة التحويل البنكي
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                جميع الحقول مطلوبة بدقة ليتم اعتمادك في دليل الأردن وتفعيل استقبال الطلبات.
              </p>
            </div>
            {!user && (
              <button
                type="button"
                onClick={() => void signInWithPopup(auth, googleProvider)}
                className="px-4 py-2 border border-slate-300 text-xs font-semibold text-slate-800 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                تسجيل بحساب Google
              </button>
            )}
          </div>

          {errorMsg && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 font-medium">
              {successMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                الاسم الكامل / اسم الورشة أو المكتب
              </label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثال: أبو محمد للسباكة الحديثة"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                البريد الإلكتروني (إجباري) *
              </label>
              <input
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-left focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                رقم الهاتف / واتساب
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="079XXXXXXX"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono-nums text-left focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                التخصص / نوع الشغل
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value as CategoryId)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                المحافظة الرئيسية
              </label>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
              >
                {JORDAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                المناطق التي تغطيها
              </label>
              <input
                type="text"
                required
                value={areas}
                onChange={(e) => setAreas(e.target.value)}
                placeholder="مثال: دابوق، خلدا، تلاع العلي، الجبيهة"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                سنوات الخبرة
              </label>
              <input
                type="number"
                min={0}
                max={70}
                required
                value={yearsExperience}
                onChange={(e) => setYearsExperience(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono-nums focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                طريقة التحويل البنكي
              </label>
              <select
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
              >
                {BANK_CHANNELS.map((ch) => (
                  <option key={ch.id} value={ch.id}>
                    {ch.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              وصف خدماتك وشغلك بالتفصيل
            </label>
            <textarea
              required
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="اكتب عن طبيعة أعمالك، الأجهزة أو المعدات المتوفرة لديك، والمناطق التي تخدمها..."
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                رقم القسيمة / مرجع التحويل البنكي
              </label>
              <input
                type="text"
                required
                dir="ltr"
                value={voucherCode}
                onChange={(e) => setVoucherCode(e.target.value)}
                placeholder="مثال: CLIQ-984210"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono-nums text-left focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                صورة إيصال / قسيمة التحويل البنكي *
              </label>
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 border border-dashed border-slate-400 rounded-lg text-xs font-semibold text-slate-700 hover:border-emerald-800 hover:bg-emerald-50/40 cursor-pointer transition-colors">
                {receiptDataUrl ? (
                  <>
                    <FileCheck className="w-4 h-4 text-emerald-800" />
                    <span className="text-emerald-900">تم إرفاق صورة الإيصال (اضغط للتغيير)</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span>اختر صورة الإيصال أو لقطة الشاشة</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => void handleFileChange(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {receiptDataUrl && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center gap-4">
              <img
                src={receiptDataUrl}
                alt="معاينة صورة التحويل البنكي"
                referrerPolicy="no-referrer"
                className="w-24 h-24 object-cover rounded-lg border border-slate-300"
              />
              <div className="text-xs text-slate-600">
                <p className="font-semibold text-slate-900 mb-1">معاينة الإيصال المرفق</p>
                <p>سيظهر هذا الإيصال مباشرة لدى الإدارة للمطابقة والموافقة على تفعيل حسابك.</p>
              </div>
            </div>
          )}

          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-100">
            <p className="text-xs text-slate-500">
              المبلغ المطلوب للباقة المختارة:{' '}
              <span className="font-mono-nums font-bold text-slate-900">
                {selectedPlan.priceJod} د.أ
              </span>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-emerald-900 text-white text-sm font-semibold rounded-xl hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {submitting ? 'جارٍ رفع البيانات والإيصال...' : 'إرسال الطلب وقسيمة التحويل للموافقة'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
