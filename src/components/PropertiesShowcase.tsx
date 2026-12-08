import React, { useMemo, useState } from 'react';
import { signInWithPopup, type User } from 'firebase/auth';
import { Building2, MapPin, Phone, X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import {
  GENERATED_IMAGES,
  type ImageKey,
  JORDAN_GOVERNORATES,
  type ListingType,
  type PropertyType,
} from '../lib/jordanData';
import {
  createPropertyListing,
  fetchPropertyContact,
  type PropertyContactDoc,
  type PropertyDoc,
} from '../lib/firestoreService';

interface PropertiesShowcaseProps {
  properties: PropertyDoc[];
  loading: boolean;
  user: User | null;
  onRefresh: () => void;
}

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  apartment: 'شقة سكنية',
  villa: 'فيلا مستقلة',
  land: 'أرض',
  commercial: 'تجاري / مكتب',
  farm: 'مزرعة / شاليه',
};

export const PropertiesShowcase: React.FC<PropertiesShowcaseProps> = ({
  properties,
  loading,
  user,
  onRefresh,
}) => {
  const [listingFilter, setListingFilter] = useState<'all' | ListingType>('all');
  const [contacts, setContacts] = useState<Record<string, PropertyContactDoc | null>>({});
  const [addOpen, setAddOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [propertyType, setPropertyType] = useState<PropertyType>('apartment');
  const [listingType, setListingType] = useState<ListingType>('sale');
  const [governorate, setGovernorate] = useState('عمّان');
  const [area, setArea] = useState('');
  const [priceJod, setPriceJod] = useState('');
  const [areaSqm, setAreaSqm] = useState('');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [description, setDescription] = useState('');
  const [phone, setPhone] = useState('');
  const [brokerName, setBrokerName] = useState('');
  const [imageKey, setImageKey] = useState<ImageKey>('abdoun_villa');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return properties.filter((p) => listingFilter === 'all' || p.listingType === listingFilter);
  }, [properties, listingFilter]);

  const handleRevealBroker = async (propId: string) => {
    if (!auth.currentUser) {
      await signInWithPopup(auth, googleProvider);
    }
    const contact = await fetchPropertyContact(propId);
    setContacts((prev) => ({ ...prev, [propId]: contact }));
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    setSubmitting(true);
    try {
      if (!auth.currentUser) {
        await signInWithPopup(auth, googleProvider);
      }
      await createPropertyListing({
        title,
        propertyType,
        listingType,
        governorate,
        area: area || governorate,
        priceJod: Number(priceJod) || 100000,
        areaSqm: Number(areaSqm) || 180,
        bedrooms: Number(bedrooms) || 0,
        bathrooms: Number(bathrooms) || 0,
        description,
        imageKey,
        phone,
        brokerName: brokerName || auth.currentUser?.displayName || 'مكتب عقاري',
      });
      setAddOpen(false);
      setTitle('');
      setDescription('');
      onRefresh();
    } catch (err) {
      setFormMsg(err instanceof Error ? err.message : 'تعذر إضافة العقار.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="properties-section" className="scroll-mt-20 bg-slate-100/70 border-y border-slate-200 py-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-emerald-800 mb-2">
              السوق العقاري الأردني الموثق
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              عقارات مختارة للبيع والإيجار في المملكة
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
              {[
                { id: 'all', label: 'الكل' },
                { id: 'sale', label: 'للبيع' },
                { id: 'rent', label: 'للإيجار' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setListingFilter(item.id as 'all' | ListingType)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    listingFilter === item.id
                      ? 'bg-emerald-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="px-4 py-2 border border-slate-300 bg-white text-slate-900 text-xs sm:text-sm font-semibold rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              + أدرج عقاراً
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2].map((i) => (
              <div key={i} className="h-80 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-slate-900 mb-2">
              لا توجد عقارات منشورة في هذا التصنيف حالياً
            </p>
            <p className="text-sm text-slate-600">
              يمكن للأدمن تفعيل العقارات الجديدة أو تهيئة نماذج العقارات من لوحة الإدارة.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((prop) => {
              const contact = contacts[prop.id];
              const imgUrl = GENERATED_IMAGES[prop.imageKey] || GENERATED_IMAGES.abdoun_villa;
              return (
                <article
                  key={prop.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="h-52 bg-slate-200 relative">
                    <img
                      src={imgUrl}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-2">
                        <span className="font-semibold text-emerald-900">
                          {prop.listingType === 'sale' ? 'للبيع' : 'للإيجار'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{PROPERTY_TYPE_LABELS[prop.propertyType]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{prop.areaSqm} م²</span>
                      </div>

                      <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                        {prop.title}
                      </h3>

                      <p className="text-xs text-slate-600 leading-relaxed mb-4 line-clamp-2">
                        {prop.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-lg font-extrabold text-slate-900 font-mono-nums">
                          {prop.priceJod.toLocaleString('en-US')} د.أ
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="w-3.5 h-3.5" />
                          {prop.governorate} — {prop.area}
                        </span>
                      </div>

                      {contact ? (
                        <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs flex items-center justify-between">
                          <span className="font-semibold text-emerald-950">{contact.brokerName}</span>
                          <span className="font-mono-nums font-bold text-emerald-900" dir="ltr">
                            {contact.phone}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleRevealBroker(prop.id)}
                          className="w-full py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-800 hover:bg-slate-50 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>
                            {user ? 'عرض رقم المعلن' : 'سجّل الدخول لعرض رقم المعلن'}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {addOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateProperty}
            className="bg-white border border-slate-200 rounded-2xl max-w-xl w-full p-6 space-y-4 my-8 relative"
          >
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="absolute left-4 top-4 p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-800" />
              <h3 className="font-display text-xl font-bold text-slate-900">
                إدراج عقار جديد للمراجعة والنشر
              </h3>
            </div>
            {formMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {formMsg}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الإعلان العقاري"
                className="sm:col-span-2 px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <select
                value={listingType}
                onChange={(e) => setListingType(e.target.value as ListingType)}
                className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="sale">للبيع</option>
                <option value="rent">للإيجار</option>
              </select>
              <select
                value={propertyType}
                onChange={(e) => setPropertyType(e.target.value as PropertyType)}
                className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="apartment">شقة</option>
                <option value="villa">فيلا</option>
                <option value="land">أرض</option>
                <option value="commercial">تجاري</option>
                <option value="farm">مزرعة</option>
              </select>
              <select
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                {JORDAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="المنطقة (مثال: دابوق)"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="number"
                required
                value={priceJod}
                onChange={(e) => setPriceJod(e.target.value)}
                placeholder="السعر بالدينار الأردني"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums"
              />
              <input
                type="number"
                required
                value={areaSqm}
                onChange={(e) => setAreaSqm(e.target.value)}
                placeholder="المساحة م²"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums"
              />
              <input
                type="number"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                placeholder="غرف النوم"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums"
              />
              <input
                type="number"
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                placeholder="الحمامات"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums"
              />
              <input
                type="text"
                required
                value={brokerName}
                onChange={(e) => setBrokerName(e.target.value)}
                placeholder="اسم المعلن / المكتب"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <input
                type="tel"
                required
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="079XXXXXXX"
                className="px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums text-left"
              />
              <select
                value={imageKey}
                onChange={(e) => setImageKey(e.target.value as ImageKey)}
                className="sm:col-span-2 px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="abdoun_villa">واجهة فيلا حجر أبيض</option>
                <option value="interior_craft">تشطيب داخلي فاخر</option>
                <option value="amman_hero">عمارة حديثة في عمّان</option>
                <option value="engineering">مخططات هندسية ومشاريع</option>
              </select>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="وصف العقار والمميزات..."
                className="sm:col-span-2 px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
              >
                {submitting ? 'جارٍ الإرسال...' : 'إرسال للموافقة الإدارية'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
