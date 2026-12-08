import React, { useMemo, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { ArrowLeft, CheckCircle2, MapPin, Search, Send } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  type CategoryId,
  JORDAN_GOVERNORATES,
  type RequestUrgency,
  SERVICE_CATEGORIES,
  VALIDATION_LIMITS,
} from '../lib/jordanData';
import { type ProviderPublicDoc, submitServiceRequest } from '../lib/firestoreService';

interface ServicesAndDirectoryProps {
  providers: ProviderPublicDoc[];
  loading: boolean;
  user: User | null;
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (cat: CategoryId | 'all') => void;
  onRequestServiceForCategory: (cat: CategoryId) => void;
  onRequestSubmitted: () => void;
}

export const ServicesAndDirectory: React.FC<ServicesAndDirectoryProps> = ({
  providers,
  loading,
  user,
  selectedCategory,
  onSelectCategory,
  onRequestServiceForCategory,
  onRequestSubmitted,
}) => {
  const [governorateFilter, setGovernorateFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Inline Citizen Service Request Broadcast Form ("اطلب الخدمة")
  const [reqCategoryId, setReqCategoryId] = useState<CategoryId | ''>('');
  const [reqGovernorate, setReqGovernorate] = useState<string>('عمّان');
  const [reqArea, setReqArea] = useState('');
  const [reqUrgency, setReqUrgency] = useState<RequestUrgency>('urgent');
  const [reqMessage, setReqMessage] = useState('');
  const [reqName, setReqName] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqSubmitting, setReqSubmitting] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);

  const matchingProviderCount = useMemo(() => {
    if (!reqCategoryId) return providers.length;
    return providers.filter((p) => p.categoryId === reqCategoryId).length;
  }, [providers, reqCategoryId]);

  const filteredProviders = useMemo(() => {
    return providers.filter((p) => {
      const catOk = selectedCategory === 'all' || p.categoryId === selectedCategory;
      const govOk = governorateFilter === 'all' || p.governorate === governorateFilter;
      const q = searchTerm.trim().toLowerCase();
      const textOk =
        !q ||
        p.displayName.toLowerCase().includes(q) ||
        p.categoryLabel.toLowerCase().includes(q) ||
        p.areas.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q);
      return catOk && govOk && textOk;
    });
  }, [providers, selectedCategory, governorateFilter, searchTerm]);

  const handleInlineRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    setReqSuccess(null);

    if (!reqCategoryId) {
      setReqError('يرجى اختيار المهنة أو الفئة المطلوبة أولاً.');
      return;
    }
    if (reqMessage.trim().length < VALIDATION_LIMITS.DESC_MIN) {
      setReqError('يرجى كتابة تفاصيل طلبك بوضوح (10 أحرف على الأقل).');
      return;
    }
    if (reqPhone.trim().length < VALIDATION_LIMITS.PHONE_MIN) {
      setReqError('يرجى إدخال رقم هاتف صحيح للتواصل.');
      return;
    }

    setReqSubmitting(true);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const res = await signInWithPopup(auth, googleProvider);
        currentUser = res.user;
      }

      const trimmedMsg = reqMessage.trim();
      const derivedTitle =
        trimmedMsg.length > 72 ? `${trimmedMsg.slice(0, 69)}...` : trimmedMsg;

      await submitServiceRequest({
        citizenDisplayName: reqName.trim() || currentUser.displayName || 'مواطن كريم',
        phone: reqPhone.trim(),
        email: currentUser.email || '',
        categoryId: reqCategoryId,
        governorate: reqGovernorate,
        area: reqArea.trim() || reqGovernorate,
        title: derivedTitle.length >= 4 ? derivedTitle : `طلب خدمة: ${reqCategoryId}`,
        description: trimmedMsg,
        urgency: reqUrgency,
        budgetHint: 'حسب الاتفاق',
      });

      const chosenCat = SERVICE_CATEGORIES.find((c) => c.id === reqCategoryId)?.label || '';
      setReqSuccess(
        `تم إرسال رسالتك بنجاح! وصل الطلب الآن إلى جميع المسجلين المعتمدين في قطاع «${chosenCat}».`
      );
      setReqMessage('');
      setReqArea('');
      onRequestSubmitted();
    } catch (err) {
      setReqError(err instanceof Error ? err.message : 'تعذر إرسال الطلب، يرجى المحاولة مجدداً.');
    } finally {
      setReqSubmitting(false);
    }
  };

  return (
    <section
      id="services-section"
      className="scroll-mt-20 max-w-[1360px] mx-auto px-4 sm:px-8 py-14 space-y-14"
    >
      {/* Inline Direct "اطلب الخدمة" Composer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-emerald-800 mb-1.5">
              إرسال مباشر للمختصين في الأردن
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              اطلب الخدمة
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              اختر المهنة أو الفئة العقارية واكتب رسالتك لتصل فوراً إلى جميع المسجلين في القطاع الذي اخترته.
            </p>
          </div>
          <p className="text-xs font-medium text-slate-600 tabular-nums shrink-0">
            {reqCategoryId
              ? `سيصل الطلب إلى ${matchingProviderCount} مزوّد معتمد في هذا القطاع`
              : `إجمالي المزودين المعتمدين: ${providers.length}`}
          </p>
        </div>

        <form onSubmit={handleInlineRequestSubmit} className="pt-6 space-y-4">
          {reqError && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
              {reqError}
            </div>
          )}
          {reqSuccess && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-900">
              {reqSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                اختر المهنة / الفئة المطلوبة *
              </label>
              <select
                required
                value={reqCategoryId}
                onChange={(e) => setReqCategoryId(e.target.value as CategoryId | '')}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="">-- اختر المهنة أو القطاع --</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">المحافظة</label>
              <select
                value={reqGovernorate}
                onChange={(e) => setReqGovernorate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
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
                المنطقة / الحي
              </label>
              <input
                type="text"
                required
                value={reqArea}
                onChange={(e) => setReqArea(e.target.value)}
                placeholder="مثال: خلدا، دابوق، وسط البلد"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                موعد التنفيذ
              </label>
              <select
                value={reqUrgency}
                onChange={(e) => setReqUrgency(e.target.value as RequestUrgency)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="urgent">عاجل اليوم</option>
                <option value="this_week">خلال هذا الأسبوع</option>
                <option value="scheduled">مجدول</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              اكتب طلبك / رسالتك للمختصين *
            </label>
            <textarea
              required
              rows={3}
              value={reqMessage}
              onChange={(e) => setReqMessage(e.target.value)}
              placeholder="اكتب هنا تفاصيل الخدمة التي تحتاجها ليتم إرسالها لجميع المسجلين في القطاع الذي اخترته..."
              className="w-full px-4 py-3 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                اسمك الكريم
              </label>
              <input
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="الاسم الكامل"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                رقم الهاتف للتواصل *
              </label>
              <input
                type="tel"
                required
                dir="ltr"
                value={reqPhone}
                onChange={(e) => setReqPhone(e.target.value)}
                placeholder="079XXXXXXX"
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm font-mono-nums text-left text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <button
              type="submit"
              disabled={reqSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Send className="w-4 h-4" />
              <span>
                {reqSubmitting ? 'جارٍ الإرسال للقطاع...' : 'إرسال الطلب لجميع المسجلين'}
              </span>
            </button>
          </div>
          {!user && (
            <p className="text-xs text-slate-500">
              عند الضغط على الإرسال سيُطلب تأكيد حساب Google بضغطة واحدة لحفظ الطلب وإيصاله للمسجلين.
            </p>
          )}
        </form>
      </div>

      {/* Equal 12 Comprehensive Real Estate & Trades Sectors */}
      <div>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-emerald-800 mb-2">
              كافة المهن والأنشطة العقارية في الأردن
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              تصفح الفئات أو اطلب الخدمة لأي قطاع
            </h2>
          </div>
          <p className="text-sm text-slate-600 max-w-md">
            جميع التخصصات العقارية والإنشائية والمنزلية متاحة بإرسال فوري لكافة المسجلين في الفئة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICE_CATEGORIES.map((cat, idx) => (
            <div
              key={cat.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <p className="text-xs text-slate-400 tabular-nums mb-1">
                  {String(idx + 1).padStart(2, '0')}. قطاع معتمد
                </p>
                <h3 className="font-display text-base font-bold text-slate-900 mb-1.5">
                  {cat.label}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed mb-3">{cat.description}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setReqCategoryId(cat.id);
                    onRequestServiceForCategory(cat.id);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:text-emerald-700 cursor-pointer"
                >
                  <span>اطلب الخدمة</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  عرض المسجلين
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Verified Providers Directory */}
      <div className="pt-4 border-t border-slate-200">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              دليل الحرفيين والمكاتب المعتمدة في الأردن
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              جميع الظاهرين هنا تم تدقيق بياناتهم وإيصالات اشتراكهم من قبل الإدارة.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث بالاسم أو المنطقة..."
                className="pr-9 pl-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800 w-56"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value as CategoryId | 'all')}
              className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
            >
              <option value="all">جميع التخصصات</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={governorateFilter}
              onChange={(e) => setGovernorateFilter(e.target.value)}
              className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
            >
              <option value="all">كل المحافظات</option>
              {JORDAN_GOVERNORATES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl p-6 animate-pulse" />
            ))}
          </div>
        ) : filteredProviders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-slate-900 mb-2">
              لا يوجد مزودون معتمدون مطابقون للتصفية الحالية
            </p>
            <p className="text-sm text-slate-600 mb-5">
              يمكنك إرسال طلب الخدمة ليصل لجميع المزودين الجدد فور اعتمادهم، أو إعادة ضبط الفلاتر.
            </p>
            <button
              type="button"
              onClick={() => {
                onSelectCategory('all');
                setGovernorateFilter('all');
                setSearchTerm('');
              }}
              className="px-4 py-2 text-sm font-semibold border border-slate-300 rounded-lg text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              عرض كل التخصصات
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProviders.map((prov) => (
              <div
                key={prov.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {prov.displayName}
                    </h3>
                    {prov.verifiedBadge && (
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-800 shrink-0"
                        aria-label="حساب موثق"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-3">
                    <span className="font-medium text-emerald-900">{prov.categoryLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">خبرة {prov.yearsExperience} سنة</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{prov.completedJobs} عمل منجز</span>
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed mb-4 line-clamp-3">
                    {prov.bio}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">
                      {prov.governorate} — {prov.areas}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRequestServiceForCategory(prov.categoryId)}
                    className="text-xs font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    اطلب الخدمة ←
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
