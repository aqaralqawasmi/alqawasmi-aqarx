import React, { useEffect, useMemo, useState } from 'react';
import { Phone, Send } from 'lucide-react';
import {
  type CategoryId,
  JORDAN_GOVERNORATES,
  SERVICE_CATEGORIES,
} from '../lib/jordanData';
import {
  fetchMyRequests,
  fetchRequestContact,
  fetchRequestResponses,
  type ProviderPrivateDoc,
  type ProviderPublicDoc,
  type RequestContactDoc,
  type RequestResponseDoc,
  type ServiceRequestDoc,
  submitProviderResponse,
  updateResponseStatus,
} from '../lib/firestoreService';
import type { User } from 'firebase/auth';

interface LiveRequestsBoardProps {
  requests: ServiceRequestDoc[];
  loading: boolean;
  user: User | null;
  myProviderPublic: ProviderPublicDoc | null;
  myProviderPrivate: ProviderPrivateDoc | null;
  onOpenRequestModal: (cat?: CategoryId) => void;
  onRefresh: () => void;
}

const URGENCY_LABELS: Record<string, string> = {
  urgent: 'عاجل اليوم',
  this_week: 'خلال أسبوع',
  scheduled: 'مجدول',
};

export const LiveRequestsBoard: React.FC<LiveRequestsBoardProps> = ({
  requests,
  loading,
  user,
  myProviderPublic,
  myProviderPrivate,
  onOpenRequestModal,
  onRefresh,
}) => {
  const [tab, setTab] = useState<'all_open' | 'my_requests'>('all_open');
  const [catFilter, setCatFilter] = useState<CategoryId | 'all'>('all');
  const [govFilter, setGovFilter] = useState<string>('all');

  const [myRequests, setMyRequests] = useState<ServiceRequestDoc[]>([]);
  const [responsesByReq, setResponsesByReq] = useState<Record<string, RequestResponseDoc[]>>({});
  const [revealedContacts, setRevealedContacts] = useState<Record<string, RequestContactDoc | null>>({});

  const [activeQuoteReq, setActiveQuoteReq] = useState<ServiceRequestDoc | null>(null);
  const [quotePrice, setQuotePrice] = useState('50');
  const [quotePhone, setQuotePhone] = useState('');
  const [quoteMessage, setQuoteMessage] = useState('');
  const [quoteSubmitting, setQuoteSubmitting] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const isApprovedProvider = myProviderPublic?.status === 'approved';

  useEffect(() => {
    if (myProviderPrivate?.phone && !quotePhone) {
      setQuotePhone(myProviderPrivate.phone);
    }
  }, [myProviderPrivate, quotePhone]);

  useEffect(() => {
    if (tab !== 'my_requests' || !user) return;
    let active = true;
    void (async () => {
      const list = await fetchMyRequests(user.uid);
      if (!active) return;
      setMyRequests(list);
      const map: Record<string, RequestResponseDoc[]> = {};
      await Promise.all(
        list.map(async (r) => {
          map[r.id] = await fetchRequestResponses(r.id);
        })
      );
      if (active) setResponsesByReq(map);
    })();
    return () => {
      active = false;
    };
  }, [tab, user]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const catOk = catFilter === 'all' || r.categoryId === catFilter;
      const govOk = govFilter === 'all' || r.governorate === govFilter;
      return catOk && govOk;
    });
  }, [requests, catFilter, govFilter]);

  const handleRevealContact = async (reqId: string) => {
    const contact = await fetchRequestContact(reqId);
    setRevealedContacts((prev) => ({ ...prev, [reqId]: contact }));
  };

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuoteReq || !myProviderPublic) return;
    setQuoteError(null);
    if (quoteMessage.trim().length < 5) {
      setQuoteError('يرجى كتابة رسالة واضحة للعميل (5 أحرف على الأقل).');
      return;
    }
    setQuoteSubmitting(true);
    try {
      await submitProviderResponse({
        requestId: activeQuoteReq.id,
        providerName: myProviderPublic.displayName,
        providerPhone: quotePhone.trim() || myProviderPrivate?.phone || '0790000000',
        estimatedPriceJod: Number(quotePrice) || 0,
        message: quoteMessage.trim(),
      });
      setActiveQuoteReq(null);
      setQuoteMessage('');
      onRefresh();
    } catch (err) {
      setQuoteError(err instanceof Error ? err.message : 'تعذر إرسال العرض.');
    } finally {
      setQuoteSubmitting(false);
    }
  };

  const handleAcceptQuote = async (reqId: string, providerId: string) => {
    await updateResponseStatus(reqId, providerId, 'accepted');
    if (user) {
      const list = await fetchMyRequests(user.uid);
      setMyRequests(list);
      const updated = await fetchRequestResponses(reqId);
      setResponsesByReq((prev) => ({ ...prev, [reqId]: updated }));
    }
    onRefresh();
  };

  return (
    <section id="requests-section" className="scroll-mt-20 bg-slate-100/70 border-y border-slate-200 py-14">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold text-emerald-800 mb-2">
              الفرص والطلبات الحية في الأردن
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              لوحة طلبات المواطنين المباشرة
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              كل طلب ينشره المواطن يصل فوراً لجميع المختصين المعتمدين في التخصص المطلوب.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Functional Segmented Tab Switcher */}
            <div className="inline-flex items-center p-1 bg-white border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setTab('all_open')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'all_open'
                    ? 'bg-emerald-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                الطلبات المفتوحة ({requests.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('my_requests')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'my_requests'
                    ? 'bg-emerald-900 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                طلباتي وعروض الأسعار
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenRequestModal()}
              className="px-4 py-2 bg-emerald-900 text-white text-xs sm:text-sm font-semibold rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              + اطلب الخدمة
            </button>
          </div>
        </div>

        {tab === 'all_open' ? (
          <>
            <div className="flex flex-wrap items-center gap-3 mb-6">
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value as CategoryId | 'all')}
                className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="all">كل التخصصات</option>
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={govFilter}
                onChange={(e) => setGovFilter(e.target.value)}
                className="px-3.5 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:border-emerald-800"
              >
                <option value="all">كل المحافظات</option>
                {JORDAN_GOVERNORATES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              {isApprovedProvider && (
                <button
                  type="button"
                  onClick={() => setCatFilter(myProviderPublic.categoryId)}
                  className="px-3.5 py-2 bg-white border border-emerald-800 text-emerald-900 text-xs font-semibold rounded-lg hover:bg-emerald-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  عرض طلبات تخصصي فقط ({myProviderPublic.categoryLabel})
                </button>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[1, 2].map((i) => (
                  <div key={i} className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : filteredRequests.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <p className="font-display text-lg font-bold text-slate-900 mb-2">
                  لا توجد طلبات مفتوحة مطابقة حالياً
                </p>
                <p className="text-sm text-slate-600 mb-5">
                  كن أول من يطلب الخدمة في هذا التخصص لتصله عروض المختصين.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenRequestModal(catFilter === 'all' ? undefined : catFilter)}
                  className="px-5 py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
                >
                  اطلب الخدمة الآن
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredRequests.map((req) => {
                  const contact = revealedContacts[req.id];
                  const isMyTrade = isApprovedProvider && myProviderPublic?.categoryId === req.categoryId;
                  return (
                    <div
                      key={req.id}
                      className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
                          <span className="font-semibold text-emerald-900">{req.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {req.governorate} — {req.area}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{URGENCY_LABELS[req.urgency] ?? req.urgency}</span>
                          {isMyTrade && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-700">مطابق لتخصصك</span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display text-lg font-bold text-slate-900 mb-2">
                          {req.title}
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed mb-4">
                          {req.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                          <span>
                            صاحب الطلب: {req.citizenDisplayName} · الميزانية: {req.budgetHint || 'حسب المعاينة'}
                          </span>
                          <span className="tabular-nums font-medium text-slate-700">
                            {req.responsesCount} عروض مقدمة
                          </span>
                        </div>

                        {contact && (
                          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-emerald-950">
                              بيانات التواصل المباشر مع المواطن:
                            </span>
                            <span className="font-mono-nums font-bold text-emerald-900" dir="ltr">
                              {contact.phone} {contact.email ? `· ${contact.email}` : ''}
                            </span>
                          </div>
                        )}

                        {isApprovedProvider ? (
                          <div className="flex flex-wrap items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setActiveQuoteReq(req);
                                setQuoteError(null);
                              }}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>تقديم عرض سعر / قبول العمل</span>
                            </button>
                            {!contact && (
                              <button
                                type="button"
                                onClick={() => void handleRevealContact(req.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
                              >
                                <Phone className="w-3.5 h-3.5" />
                                <span>إظهار رقم المواطن</span>
                              </button>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500">
                            بيانات الاتصال محمية ومتاحة حصراً للمزودين المعتمدين من الإدارة.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        ) : !user ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-slate-900 mb-2">
              سجّل الدخول لعرض طلباتك وعروض الحرفيين
            </p>
            <p className="text-sm text-slate-600 mb-4">
              عند إرسال أي طلب عبر حساب Google الخاص بك، يمكنك متابعة جميع عروض الأسعار هنا وقبول الأنسب.
            </p>
          </div>
        ) : myRequests.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="font-display text-lg font-bold text-slate-900 mb-2">
              لم ترسل أي طلبات خدمة حتى الآن
            </p>
            <button
              type="button"
              onClick={() => onOpenRequestModal()}
              className="mt-3 px-5 py-2.5 bg-emerald-900 text-white text-sm font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              إرسال أول طلب خدمة
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {myRequests.map((req) => {
              const responses = responsesByReq[req.id] || [];
              return (
                <div key={req.id} className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="text-xs text-slate-500 mb-1">
                        {req.categoryLabel} · {req.governorate} — {req.area} · الحالة:{' '}
                        {req.status === 'open'
                          ? 'مفتوح'
                          : req.status === 'in_progress'
                            ? 'قيد التنفيذ'
                            : 'مكتمل'}
                      </p>
                      <h3 className="font-display text-lg font-bold text-slate-900">{req.title}</h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-900 tabular-nums">
                      {responses.length} عروض وصلت
                    </span>
                  </div>

                  {responses.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      بانتظار استجابة الحرفيين المعتمدين في تخصص {req.categoryLabel}.
                    </p>
                  ) : (
                    <div className="mt-4 border-t border-slate-100 pt-4 space-y-3">
                      {responses.map((resp) => (
                        <div
                          key={resp.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 bg-slate-50 rounded-lg border border-slate-200"
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {resp.providerName} ·{' '}
                              <span className="font-mono-nums text-emerald-900">
                                {resp.estimatedPriceJod} د.أ
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 mt-1">{resp.message}</p>
                            <p className="text-xs text-slate-500 font-mono-nums mt-1" dir="ltr">
                              هاتف المزوّد: {resp.providerPhone}
                            </p>
                          </div>
                          <div>
                            {resp.status === 'accepted' ? (
                              <span className="text-xs font-bold text-emerald-800">تم قبول العرض</span>
                            ) : resp.status === 'declined' ? (
                              <span className="text-xs text-slate-400">مرفوض</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleAcceptQuote(req.id, resp.id)}
                                className="px-4 py-2 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 cursor-pointer whitespace-nowrap shrink-0"
                              >
                                اعتماد هذا الحرفي
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quote Modal for Approved Providers */}
      {activeQuoteReq && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitQuote}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-slate-900">
              إرسال عرض سعر على طلب: {activeQuoteReq.title}
            </h3>
            {quoteError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {quoteError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  التكلفة التقديرية (دينار أردني)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={quotePrice}
                  onChange={(e) => setQuotePrice(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  هاتفك للتواصل المباشر
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={quotePhone}
                  onChange={(e) => setQuotePhone(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm font-mono-nums text-left"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                تفاصيل العرض وموعد الحضور
              </label>
              <textarea
                required
                rows={3}
                value={quoteMessage}
                onChange={(e) => setQuoteMessage(e.target.value)}
                placeholder="مثال: متاح للمعاينة اليوم الساعة 4 عصراً، يشمل الكفالة..."
                className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveQuoteReq(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={quoteSubmitting}
                className="px-5 py-2.5 bg-emerald-900 text-white text-xs font-semibold rounded-lg hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
              >
                {quoteSubmitting ? 'جارٍ الإرسال...' : 'إرسال العرض للمواطن'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
