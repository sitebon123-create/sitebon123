import { useCallback, useEffect, useMemo, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Gift,
  LogOut,
  Package,
  RefreshCw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { formatGiftRequestReference } from '../lib/giftValidation';
import {
  getActiveGiftOffers,
  getMyGiftRequests,
} from '../services/giftService';
import type { CustomerGiftRequest, GiftOffer } from '../types/database';
import { GiftStatusLabel } from '../components/common/GiftStatusLabel';
import { GiftOfferCard } from '../components/gifts/GiftOfferCard';
import { GiftRequestForm } from '../components/gifts/GiftRequestForm';

export function CustomerGiftsPage() {
  const { signOut } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const gc = t.gifts.customer;

  const [offers, setOffers] = useState<GiftOffer[]>([]);
  const [requests, setRequests] = useState<CustomerGiftRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [recentSuccessOfferId, setRecentSuccessOfferId] = useState<string | null>(
    null
  );

  const loadGiftsData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [offersRes, requestsRes] = await Promise.all([
      getActiveGiftOffers(),
      getMyGiftRequests(),
    ]);

    if (offersRes.error || requestsRes.error) {
      setError(offersRes.error || requestsRes.error);
    }

    setOffers(offersRes.data);
    setRequests(requestsRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadGiftsData();
  }, [loadGiftsData]);

  const requestsByOfferId = useMemo(() => {
    const map = new Map<string, CustomerGiftRequest>();
    for (const req of requests) {
      map.set(req.gift_offer_id, req);
    }
    return map;
  }, [requests]);

  const offersById = useMemo(() => {
    const map = new Map<string, GiftOffer>();
    for (const offer of offers) {
      map.set(offer.id, offer);
    }
    return map;
  }, [offers]);

  const selectedOffer = useMemo(() => {
    if (!selectedOfferId) return null;
    return offersById.get(selectedOfferId) ?? null;
  }, [selectedOfferId, offersById]);

  const selectedOfferExistingRequest = selectedOffer
    ? requestsByOfferId.get(selectedOffer.id) ?? null
    : null;

  async function handleSignOut() {
    await signOut();
    navigate('/', { replace: true });
  }

  async function handleRequestSuccess(created: CustomerGiftRequest) {
    setRecentSuccessOfferId(created.gift_offer_id);
    // Re-fetch authoritative requests from Supabase so status & timestamps always reflect DB state
    const refreshed = await getMyGiftRequests();
    if (!refreshed.error) {
      setRequests(refreshed.data);
    } else {
      setRequests((prev) => [
        created,
        ...prev.filter((r) => r.id !== created.id),
      ]);
    }
  }

  function formatDate(iso: string | null): string {
    if (!iso) return '—';
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  }

  function resolveFieldLabel(offerId: string, fieldKey: string): string {
    const matchedOffer = offersById.get(offerId);
    const matchedField = matchedOffer?.form_fields.find(
      (f) => f.key === fieldKey
    );
    if (!matchedField) return fieldKey;
    return lang === 'ar' ? matchedField.label_ar : matchedField.label_en;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-7 sm:py-10 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
      {/* Header & Account Sub-Navigation */}
      <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            {gc.heading}
          </h1>
          <p className="text-sm text-slate-400">{gc.subtitle}</p>
        </div>

        <div className="flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <NavLink
            to="/account"
            end
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <User className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navProfile}</span>
          </NavLink>

          <NavLink
            to="/account/orders"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <Package className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navOrders}</span>
          </NavLink>

          <NavLink
            to="/account/gifts"
            className={({ isActive }) =>
              `inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-indigo-600/20 text-white border border-indigo-500/40'
                  : 'border border-slate-800 bg-[#101524] text-slate-300 hover:text-white'
              }`
            }
          >
            <Gift className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-hidden="true" />
            <span>{t.account.navGifts}</span>
          </NavLink>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] h-11 sm:h-10 shrink-0 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3.5 text-xs font-medium text-slate-300 whitespace-nowrap transition-colors hover:border-slate-700 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.nav.signOut}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Section 1: Available Gift Offers */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-white">
            {gc.availableOffersHeading}
          </h2>
          <button
            type="button"
            onClick={loadGiftsData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{gc.refreshButton}</span>
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="h-72 animate-pulse rounded-xl border border-slate-800 bg-[#101524]"
              />
            ))}
          </div>
        ) : offers.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-[#101524] px-6 py-14 text-center space-y-2">
            <Gift
              className="mx-auto h-8 w-8 text-indigo-400/60"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-white">
              {gc.emptyOffersTitle}
            </h3>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
              {gc.emptyOffersBody}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((offer) => (
              <GiftOfferCard
                key={offer.id}
                offer={offer}
                existingRequest={requestsByOfferId.get(offer.id) ?? null}
                onSelect={(selected) => {
                  setRecentSuccessOfferId(null);
                  setSelectedOfferId(selected.id);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 2: My Gift Requests History */}
      <section className="space-y-5 border-t border-slate-800/80 pt-8">
        <h2 className="text-lg font-bold text-white">{gc.myRequestsHeading}</h2>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 animate-pulse rounded-xl border border-slate-800 bg-[#101524]"
              />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-[#101524] px-6 py-12 text-center space-y-2">
            <h3 className="text-sm font-semibold text-white">
              {gc.emptyRequestsTitle}
            </h3>
            <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
              {gc.emptyRequestsBody}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => {
              const refCode = formatGiftRequestReference(req.id);
              const giftName =
                lang === 'ar'
                  ? req.gift_name_ar_snapshot
                  : req.gift_name_en_snapshot;
              const entries = Object.entries(req.request_data);

              return (
                <article
                  key={req.id}
                  className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 sm:p-5 space-y-4"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-base font-bold text-white break-words">
                          {giftName}
                        </h3>
                        <span className="font-mono text-xs text-slate-400 break-all">
                          {refCode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {gc.submittedOnLabel}: {formatDate(req.created_at)}
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#090C15] px-3 py-2 self-start">
                      <GiftStatusLabel
                        status={req.status}
                        showCustomerDescription
                      />
                    </div>
                  </div>

                  {entries.length > 0 && (
                    <div className="rounded-lg border border-slate-800/80 bg-[#090C15] p-3.5 space-y-2">
                      <p className="text-[11px] font-semibold text-slate-400">
                        {gc.submittedDetailsLabel}
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {entries.map(([key, value]) => (
                          <div key={key} className="text-xs">
                            <span className="text-slate-500">
                              {resolveFieldLabel(req.gift_offer_id, key)}:{' '}
                            </span>
                            <span className="font-mono text-slate-200 break-all">
                              {value}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {(req.processed_at ||
                    req.invitation_sent_at ||
                    req.activated_at) && (
                    <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-800/70 pt-3 text-[11px] text-slate-400">
                      {req.processed_at && (
                        <span>
                          {gc.processedAtLabel}:{' '}
                          <span className="text-slate-300">
                            {formatDate(req.processed_at)}
                          </span>
                        </span>
                      )}
                      {req.invitation_sent_at && (
                        <span>
                          {gc.invitationSentAtLabel}:{' '}
                          <span className="text-sky-300">
                            {formatDate(req.invitation_sent_at)}
                          </span>
                        </span>
                      )}
                      {req.activated_at && (
                        <span>
                          {gc.activatedAtLabel}:{' '}
                          <span className="text-emerald-300">
                            {formatDate(req.activated_at)}
                          </span>
                        </span>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Gift Offer Detail & Request Modal */}
      {selectedOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-gift-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
        >
          <div className="max-h-[92dvh] w-full max-w-xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7 space-y-5">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4">
              <div className="min-w-0 space-y-1">
                <h2
                  id="customer-gift-modal-title"
                  className="text-base sm:text-lg font-bold text-white break-words"
                >
                  {lang === 'ar' ? selectedOffer.name_ar : selectedOffer.name_en}
                </h2>
                {(lang === 'ar'
                  ? selectedOffer.benefit_ar
                  : selectedOffer.benefit_en) && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-indigo-300">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="break-words">
                      {lang === 'ar'
                        ? selectedOffer.benefit_ar
                        : selectedOffer.benefit_en}
                    </span>
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedOfferId(null);
                  setRecentSuccessOfferId(null);
                }}
                aria-label={gc.closeModal}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Optional Offer Image */}
            {selectedOffer.resolved_image_url && (
              <div className="aspect-[16/9] w-full overflow-hidden rounded-xl border border-slate-800 bg-[#090C15]">
                <img
                  src={selectedOffer.resolved_image_url}
                  alt={
                    lang === 'ar' ? selectedOffer.name_ar : selectedOffer.name_en
                  }
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            {/* Description & Processing Time */}
            <div className="space-y-3">
              {(lang === 'ar'
                ? selectedOffer.description_ar
                : selectedOffer.description_en) && (
                <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                  {lang === 'ar'
                    ? selectedOffer.description_ar
                    : selectedOffer.description_en}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C15] px-3.5 py-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-indigo-400" aria-hidden="true" />
                  <span>{gc.processingTimeLabel}</span>
                </span>
                <span className="font-mono font-semibold text-white font-tabular">
                  {selectedOffer.processing_time_hours} {gc.hoursUnit}
                </span>
              </div>
            </div>

            {/* Confirmation message immediately after submission */}
            {recentSuccessOfferId === selectedOffer.id && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-3.5 text-xs leading-relaxed text-emerald-200">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  {gc.successMessageTemplate.replace(
                    '{hours}',
                    String(selectedOffer.processing_time_hours)
                  )}
                </span>
              </div>
            )}

            {/* Existing Request View OR Dynamic Request Form */}
            <div className="border-t border-slate-800 pt-5">
              {selectedOfferExistingRequest ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-400">
                        {gc.requestRefLabel}:{' '}
                        <span className="font-mono text-white">
                          {formatGiftRequestReference(
                            selectedOfferExistingRequest.id
                          )}
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatDate(selectedOfferExistingRequest.created_at)}
                      </span>
                    </div>

                    <div className="border-t border-slate-800/80 pt-3 space-y-1">
                      <p className="text-[11px] text-slate-500">
                        {gc.statusLabel}
                      </p>
                      <GiftStatusLabel
                        status={selectedOfferExistingRequest.status}
                        showCustomerDescription
                      />
                    </div>

                    {Object.keys(selectedOfferExistingRequest.request_data)
                      .length > 0 && (
                      <div className="border-t border-slate-800/80 pt-3 space-y-1.5">
                        <p className="text-[11px] text-slate-500">
                          {gc.submittedDetailsLabel}
                        </p>
                        {Object.entries(
                          selectedOfferExistingRequest.request_data
                        ).map(([key, val]) => (
                          <div key={key} className="text-xs">
                            <span className="text-slate-400">
                              {resolveFieldLabel(selectedOffer.id, key)}:{' '}
                            </span>
                            <span className="font-mono text-white break-all">
                              {val}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOfferId(null);
                        setRecentSuccessOfferId(null);
                      }}
                      className="inline-flex min-h-[44px] h-11 sm:h-10 w-full sm:w-auto items-center justify-center rounded-lg border border-slate-700 px-5 text-xs font-semibold text-slate-200 hover:border-slate-600 hover:text-white"
                    >
                      {gc.closeModal}
                    </button>
                  </div>
                </div>
              ) : (
                <GiftRequestForm
                  offer={selectedOffer}
                  onSuccess={handleRequestSuccess}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
