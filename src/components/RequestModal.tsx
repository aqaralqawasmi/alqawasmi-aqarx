import React, { useEffect, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  type CategoryId,
  JORDAN_GOVERNORATES,
  type RequestUrgency,
  SERVICE_CATEGORIES,
  VALIDATION_LIMITS,
} from '../lib/jordanData';
import { submitServiceRequest } from '../lib/firestoreService';

interface RequestModalProps {
  open: boolean;
  initialCategory: CategoryId | '';
  user: User | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const RequestModal: React.FC<RequestModalProps> = ({
  open,
  initialCategory,
  user,
  onClose,
  onSuccess,
}) => {
  const [categoryId, setCategoryId] = useState<CategoryId | ''>(initialCategory);
  const [governorate, setGovernorate] = useState<string>('عمّان');
  const [area, setArea] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<RequestUrgency>('urgent');
  const [budgetHint, setBudgetHint] = useState('');
  const [citizenDisplayName, setCitizenDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setCategoryId(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (user) {
      if (!citizenDisplayName && user.displayName) setCitizenDisplayName(user.displayName);
      if (!email && user.email) setEmail(user.email);
    }
  }, [user, citizenDisplayName, email]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!categoryId) {
      setErrorMsg('يرجى اختيار المهنة أو الفئة المطلوبة أولاً.');
      return;
    }
    if (title.trim().length < VALIDATION_LIMITS.TITLE_MIN) {
      setErrorMsg('يرجى كتابة عنوان واضح للطلب (4 أحرف على الأقل).');
      return;
    }
    if (description.trim().length < VALIDATION_LIMITS.DESC_MIN) {
      setErrorMsg('يرجى كتابة وصف مختصر للمشكلة أو العمل المطلوب (10 أحرف على الأقل).');
      return;
    }
    if (phone.trim().length < VALIDATION_LIMITS.PHONE_MIN) {
      setErrorMsg('يرجى إدخال رقم هاتف أردني صالح للتواصل.');
      return;
    }

    setSubmitting(true);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const res = await signInWithPopup(auth, googleProvider);
        currentUser = res.user;
      }

      await submitServiceRequest({
        citizenDisplayName: citizenDisplayName.trim() || currentUser.displayName || 'مواطن كريم',
        phone: phone.trim(),
        email: email.trim() || currentUser.email || '',
        categoryId,
        governorate,
        area: area.trim() || governorate,
        title: title.trim(),
        description: description.trim(),
        urgency,
        budgetHint: budgetHint.trim() || 'حسب المعاينة',
      });

      setDone(true);
      onSuccess();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر إرسال الطلب، يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setDone(false);
    setErrorMsg(null);
    setTitle('');
    setDescription('');
    setArea('');
    setBudgetHint('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 sm:p-8 my-8 relative">
        <button
          type="button"
          onClick={resetAndClose}
          aria-label="إغلاق"
          className="absolute left-5 top-5 p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {done ? (
          <div className="py-8 text-center">
            <h3 className="font-display text-2xl font-bold text-slate-900 mb-3">
              تم نشر طلبك وإيصاله لكافة المختصين
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-6">
              أصبح طلبك الآن ظاهراً في لوحة الطلبات المباشرة لجميع مزودي هذا التخصص المعتمدين في قاعدة البيانات، وستبدأ باستقبال عروض الأسعار والاتصالات قريباً.
            </p>
            <button
              type="button"
              onClick={resetAndClose}
              className="px-6 py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              متابعة التصفح
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <p className="text-xs font-semibold text-emerald-800 mb-1">
                بث فوري لجميع مزودي الخدمة
              </p>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                اطلب الخدمة
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                اختر المهنة أو الفئة المطلوبة واكتب رسالتك ليصل الطلب لكافة المسجلين في هذا القطاع.
              </p>
            </div>

            {errorMsg && (
              <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  المهنة / الفئة المطلوبة *
                </label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value as CategoryId | '')}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  مستوى الاستعجال
                </label>
                <select
                  value={urgency}
                  onChange={(e) => setUrgency(e.target.value as RequestUrgency)}
                  className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
                >
                  <option value="urgent">عاجل (اليوم / طارئ)</option>
                  <option value="this_week">خلال هذا الأسبوع</option>
                  <option value="scheduled">عمل مجدول / مقاولة</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">المحافظة</label>
                <select
                  value={governorate}
                  onChange={(e) => setGovernorate(e.target.value)}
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
                  الحي أو المنطقة
                </label>
                <input
                  type="text"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="مثال: خلدا، دابوق، شارع الجامعة"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                عنوان الطلب
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="اكتب عنواناً مختصراً لطلبك..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                تفاصيل العمل المطلوب
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اشرح تفاصيل المشكلة أو المساحة أو المواصفات المطلوبة..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  اسمك الكريم
                </label>
                <input
                  type="text"
                  required
                  value={citizenDisplayName}
                  onChange={(e) => setCitizenDisplayName(e.target.value)}
                  placeholder="الاسم الأول واللقب"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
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
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 font-mono-nums text-left focus:outline-none focus:border-emerald-800"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  الميزانية التقديرية (اختياري)
                </label>
                <input
                  type="text"
                  value={budgetHint}
                  onChange={(e) => setBudgetHint(e.target.value)}
                  placeholder="مثال: ٥٠ - ١٠٠ د.أ"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
                />
              </div>
            </div>

            <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
              <p className="text-xs text-slate-500">
                {user
                  ? `متصل بالحساب: ${user.email}`
                  : 'سيُطلب توثيق حساب Google بضغطة واحدة لحماية الطلبات من السبام.'}
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-emerald-900 text-white text-sm font-semibold rounded-xl hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {submitting ? 'جارٍ الإرسال للمختصين...' : 'نشر الطلب الآن'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
