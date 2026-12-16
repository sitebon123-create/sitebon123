import { useMemo, useState } from 'react';
import { Check, Copy, Pencil, RefreshCw, Search } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { formatGiftRequestReference } from '../../lib/giftValidation';
import {
  GIFT_REQUEST_STATUSES,
  type AdminGiftRequest,
  type AdminGiftRequestUpdateInput,
  type GiftOffer,
  type GiftRequestStatus,
} from '../../types/database';
import { GiftStatusLabel } from '../common/GiftStatusLabel';
import { AdminGiftRequestModal } from './AdminGiftRequestModal';

interface AdminGiftRequestsProps {
  offers: GiftOffer[];
  requests: AdminGiftRequest[];
  adminNotesError: string | null;
  readOnly: boolean;
  onRefresh: () => void;
  onUpdateRequest: (
    requestId: string,
    input: AdminGiftRequestUpdateInput
  ) => Promise<{ error: string | null }>;
}

export function AdminGiftRequests({
  offers,
  requests,
  adminNotesError,
  readOnly,
  onRefresh,
  onUpdateRequest,
}: AdminGiftRequestsProps) {
  const { lang, t } = useLanguage();
  const ga = t.gifts.admin;

  const [search, setSearch] = useState('');
  const [offerFilter, setOfferFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | GiftRequestStatus>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const offersById = useMemo(() => {
    const map = new Map<string, GiftOffer>();
    for (const offer of offers) {
      map.set(offer.id, offer);
    }
    return map;
  }, [offers]);

  const filterOfferOptions = useMemo(() => {
    const seen = new Map<string, { id: string; label: string }>();
    for (const offer of offers) {
      seen.set(offer.id, {
        id: offer.id,
        label: lang === 'ar' ? offer.name_ar : offer.name_en,
      });
    }
    for (const req of requests) {
      if (!seen.has(req.gift_offer_id)) {
        seen.set(req.gift_offer_id, {
          id: req.gift_offer_id,
          label:
            lang === 'ar'
              ? req.gift_name_ar_snapshot
              : req.gift_name_en_snapshot,
        });
      }
    }
    return Array.from(seen.values());
  }, [offers, requests, lang]);

  const filteredRequests = useMemo(() => {
    const q = search.trim().toLowerCase();

    const matched = requests.filter((req) => {
      if (offerFilter !== 'all' && req.gift_offer_id !== offerFilter) {
        return false;
      }
      if (statusFilter !== 'all' && req.status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const refCode = formatGiftRequestReference(req.id).toLowerCase();
      const customerName = req.customer_profile?.full_name?.toLowerCase() ?? '';
      const customerPhone = req.customer_profile?.phone?.toLowerCase() ?? '';
      const accountEmail = req.account_email.toLowerCase();
      const giftNameAr = req.gift_name_ar_snapshot.toLowerCase();
      const giftNameEn = req.gift_name_en_snapshot.toLowerCase();
      const dataValues = Object.values(req.request_data).join(' ').toLowerCase();
      const dataKeys = Object.keys(req.request_data).join(' ').toLowerCase();

      return (
        refCode.includes(q) ||
        customerName.includes(q) ||
        customerPhone.includes(q) ||
        accountEmail.includes(q) ||
        giftNameAr.includes(q) ||
        giftNameEn.includes(q) ||
        dataValues.includes(q) ||
        dataKeys.includes(q)
      );
    });

    return [...matched].sort((a, b) => {
      const timeA = new Date(a.created_at).getTime();
      const timeB = new Date(b.created_at).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [requests, search, offerFilter, statusFilter, sortOrder]);

  const selectedRequest = useMemo(() => {
    if (!selectedRequestId) return null;
    return requests.find((r) => r.id === selectedRequestId) ?? null;
  }, [selectedRequestId, requests]);

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => {
        setCopiedId((current) => (current === key ? null : current));
      }, 1500);
    } catch {
      // Clipboard API unavailable
    }
  }

  function formatDate(iso: string): string {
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

  return (
    <div className="space-y-4">
      {/* Filters toolbar */}
      <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:flex-1 sm:min-w-[220px]">
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={ga.requestsSearchPlaceholder}
            className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#101524] ps-9 pe-3 text-base sm:text-xs text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <select
          value={offerFilter}
          onChange={(e) => setOfferFilter(e.target.value)}
          aria-label={ga.colGift}
          className="h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3 text-base sm:text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">{ga.allOffersFilter}</option>
          {filterOfferOptions.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as 'all' | GiftRequestStatus)
          }
          aria-label={ga.colRequestStatus}
          className="h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3 text-base sm:text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="all">{ga.allStatusesFilter}</option>
          {GIFT_REQUEST_STATUSES.map((st) => (
            <option key={st} value={st}>
              {t.giftStatuses.short[st]}
            </option>
          ))}
        </select>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'newest' | 'oldest')}
          aria-label={ga.colDate}
          className="h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-800 bg-[#101524] px-3 text-base sm:text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="newest">{ga.sortNewest}</option>
          <option value="oldest">{ga.sortOldest}</option>
        </select>

        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#101524] px-3 text-xs font-medium text-slate-200 hover:border-slate-700"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.catalog.retry}</span>
        </button>
      </div>

      {adminNotesError && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-3 text-xs text-amber-200 break-words">
          {adminNotesError}
        </div>
      )}

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {filteredRequests.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-4 py-10 text-center">
            <p className="text-sm font-semibold text-white">
              {ga.emptyRequestsTitle}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {ga.emptyRequestsBody}
            </p>
          </div>
        ) : (
          filteredRequests.map((req) => {
            const refCode = formatGiftRequestReference(req.id);
            const giftName =
              lang === 'ar'
                ? req.gift_name_ar_snapshot
                : req.gift_name_en_snapshot;
            const offer = offersById.get(req.gift_offer_id);
            const entries = Object.entries(req.request_data);
            const accountCopyKey = `mob_acct_${req.id}`;

            return (
              <div
                key={req.id}
                className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-white break-all">
                      {refCode}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white break-words">
                      {giftName}
                    </p>
                  </div>
                  <GiftStatusLabel status={req.status} />
                </div>

                <div className="space-y-1 text-xs border-t border-slate-800/70 pt-3">
                  <p className="font-medium text-white break-words">
                    {req.customer_profile?.full_name ||
                      t.admin.ordersManager.noProfileValue}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] text-slate-400 break-all">
                      {req.account_email}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(accountCopyKey, req.account_email)}
                      aria-label={`${ga.copyButton} ${req.account_email}`}
                      className="inline-flex min-h-[28px] items-center justify-center rounded border border-slate-800 bg-[#090C15] px-1.5 text-slate-400 hover:text-white shrink-0"
                    >
                      {copiedId === accountCopyKey ? (
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {entries.length > 0 && (
                  <div className="space-y-1.5 rounded-lg border border-slate-800/80 bg-[#090C15] p-3">
                    {entries.map(([key, value]) => {
                      const matchedField = offer?.form_fields.find(
                        (f) => f.key === key
                      );
                      const label = matchedField
                        ? lang === 'ar'
                          ? matchedField.label_ar
                          : matchedField.label_en
                        : key;
                      const valCopyKey = `mob_val_${req.id}_${key}`;
                      return (
                        <div
                          key={key}
                          className="flex items-start justify-between gap-2 text-[11px]"
                        >
                          <div className="min-w-0">
                            <span className="text-slate-500">{label}: </span>
                            <span className="font-mono text-slate-200 break-all">
                              {value}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleCopy(valCopyKey, value)}
                            aria-label={`${ga.copyButton} ${value}`}
                            className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white shrink-0"
                          >
                            {copiedId === valCopyKey ? (
                              <Check
                                className="h-3 w-3 text-emerald-400"
                                aria-hidden="true"
                              />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {req.admin_note && (
                  <p className="text-[11px] text-slate-400 break-words">
                    <span className="text-slate-500">{ga.colAdminNote}: </span>
                    {req.admin_note}
                  </p>
                )}

                <div className="flex flex-col gap-2.5 border-t border-slate-800/80 pt-3">
                  <span className="text-[11px] text-slate-500">
                    {formatDate(req.created_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedRequestId(req.id)}
                    className="inline-flex min-h-[44px] h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#151C30] px-3 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#1B243D]"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ga.manageRequestButton}</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table (>= 768px) */}
      <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
        <table className="w-full text-start text-xs">
          <thead className="border-b border-slate-800 bg-[#0D1220] text-slate-400">
            <tr>
              <th className="px-4 py-3 text-start font-semibold">{ga.colRequestId}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colGift}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colCustomer}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colRequestData}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colDate}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colRequestStatus}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colAdminNote}</th>
              <th className="px-4 py-3 text-end font-semibold">{ga.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center">
                  <p className="text-sm font-semibold text-white">
                    {ga.emptyRequestsTitle}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {ga.emptyRequestsBody}
                  </p>
                </td>
              </tr>
            ) : (
              filteredRequests.map((req) => {
                const refCode = formatGiftRequestReference(req.id);
                const giftName =
                  lang === 'ar'
                    ? req.gift_name_ar_snapshot
                    : req.gift_name_en_snapshot;
                const offer = offersById.get(req.gift_offer_id);
                const entries = Object.entries(req.request_data);
                const accountCopyKey = `acct_${req.id}`;

                return (
                  <tr
                    key={req.id}
                    className="transition-colors hover:bg-slate-800/30 align-top"
                  >
                    <td className="px-4 py-3 font-mono font-semibold text-white whitespace-nowrap">
                      {refCode}
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-medium text-white max-w-[170px] truncate">
                        {giftName}
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-medium text-white truncate max-w-[190px]">
                        {req.customer_profile?.full_name ||
                          t.admin.ordersManager.noProfileValue}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-400 truncate max-w-[180px]">
                          {req.account_email}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(accountCopyKey, req.account_email)}
                          aria-label={`${ga.copyButton} ${req.account_email}`}
                          className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-white shrink-0"
                        >
                          {copiedId === accountCopyKey ? (
                            <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3 w-3" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      {entries.length === 0 ? (
                        <span className="text-slate-500">—</span>
                      ) : (
                        <div className="space-y-1 max-w-[240px]">
                          {entries.map(([key, value]) => {
                            const matchedField = offer?.form_fields.find(
                              (f) => f.key === key
                            );
                            const label = matchedField
                              ? lang === 'ar'
                                ? matchedField.label_ar
                                : matchedField.label_en
                              : key;
                            const valCopyKey = `val_${req.id}_${key}`;
                            return (
                              <div
                                key={key}
                                className="flex items-center gap-1.5 text-[11px]"
                              >
                                <span className="text-slate-500 shrink-0">
                                  {label}:
                                </span>
                                <span className="font-mono text-slate-200 truncate">
                                  {value}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(valCopyKey, value)}
                                  aria-label={`${ga.copyButton} ${value}`}
                                  className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-white shrink-0"
                                >
                                  {copiedId === valCopyKey ? (
                                    <Check
                                      className="h-3 w-3 text-emerald-400"
                                      aria-hidden="true"
                                    />
                                  ) : (
                                    <Copy className="h-3 w-3" aria-hidden="true" />
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {formatDate(req.created_at)}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <GiftStatusLabel status={req.status} />
                    </td>

                    <td className="px-4 py-3">
                      <div className="text-[11px] text-slate-400 truncate max-w-[160px]">
                        {req.admin_note || '—'}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedRequestId(req.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#151C30] px-3 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#1B243D]"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>{ga.manageRequestButton}</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedRequest && (
        <AdminGiftRequestModal
          request={selectedRequest}
          offer={offersById.get(selectedRequest.gift_offer_id) ?? null}
          readOnly={readOnly}
          adminNotesError={adminNotesError}
          onClose={() => setSelectedRequestId(null)}
          onSubmit={onUpdateRequest}
        />
      )}
    </div>
  );
}
