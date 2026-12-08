import React, { useState } from 'react';
import { ArrowLeft, Building2, ShieldCheck } from 'lucide-react';
import { GENERATED_IMAGES } from '../lib/jordanData';

interface HeroSectionProps {
  providersCount: number;
  openRequestsCount: number;
  propertiesCount: number;
  onOpenRequestModal: () => void;
  onGoToProviderPortal: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  providersCount,
  openRequestsCount,
  propertiesCount,
  onOpenRequestModal,
  onGoToProviderPortal,
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="bg-white border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Narrative & Primary Conversion */}
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-emerald-800 tracking-wide mb-4">
              المملكة الأردنية الهاشمية · جميع المحافظات الإثنتي عشرة
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 leading-[1.22] text-balance mb-5">
              كل الخدمات العقارية والمهن الإنشائية في الأردن، في مكان واحد.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-8">
              اختر المهنة أو الفئة العقارية واكتب طلبك خلال ثوانٍ ليصل فوراً إلى جميع المسجلين والمعتمدين في القطاع الذي اخترته، أو سجّل مهنتك بقسيمة بنكية موثقة لتصلك فرص العمل يومياً.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenRequestModal}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 bg-emerald-900 text-white text-sm sm:text-base font-semibold rounded-xl hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>اطلب الخدمة</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onGoToProviderPortal}
                className="px-5 py-3.5 text-sm sm:text-base font-semibold text-slate-800 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                سجّل كحرفي أو مكتب عقاري
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-800" />
                تحقق إداري من كل قسيمة وحوالة بنكية
              </span>
              <span aria-hidden="true">·</span>
              <span>وصول الطلب لكافة مزودي التخصص فوراً</span>
              <span aria-hidden="true">·</span>
              <span>دفع عبر كليك والبنوك الأردنية</span>
            </div>
          </div>

          {/* Dominant Visual Asset */}
          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgError ? (
                <img
                  src={GENERATED_IMAGES.amman_hero}
                  alt="عمارة حجرية أردنية حديثة في عمان"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-800 via-emerald-950 to-slate-900 flex flex-col items-center justify-center text-white p-8">
                  <Building2 className="w-12 h-12 text-amber-400 mb-3" />
                  <p className="font-display text-lg font-bold">ديار الأردن للعقارات والخدمات</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent p-6">
                <p className="text-xs text-amber-300 font-medium mb-1">
                  عمّان · إربد · الزرقاء · العقبة · وجميع المحافظات
                </p>
                <p className="text-sm sm:text-base text-white font-semibold">
                  ربط مباشر بين المواطن وأصحاب المهن والشركات العقارية المرخصة
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-Column Platform Summary Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 bg-slate-50/70">
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">الأنشطة العقارية والمهنية</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">12 قطاعاً</p>
            <p className="text-xs text-slate-600 mt-1">من المواسرجي إلى المكاتب الهندسية</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">المختصون المعتمدون حالياً</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {providersCount} مزوّد
            </p>
            <p className="text-xs text-slate-600 mt-1">تم تدقيق حوالاتهم وتفعيلهم</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">طلبات المواطنين المفتوحة</p>
            <p className="font-display text-2xl font-bold text-emerald-900 tabular-nums">
              {openRequestsCount} طلب
            </p>
            <p className="text-xs text-slate-600 mt-1">تصل مباشرة لأهل الاختصاص</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-slate-500 mb-1">العقارات المدرجة للبيع والإيجار</p>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {propertiesCount} عقار
            </p>
            <p className="text-xs text-slate-600 mt-1">فلل، شقق، أراضي، ومكاتب</p>
          </div>
        </div>
      </div>
    </section>
  );
};
