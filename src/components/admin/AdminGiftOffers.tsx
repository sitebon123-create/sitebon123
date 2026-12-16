import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Gift,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type {
  AdminGiftRequest,
  GiftOffer,
  GiftOfferMutationInput,
} from '../../types/database';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { AdminGiftOfferModal } from './AdminGiftOfferModal';

interface AdminGiftOffersProps {
  offers: GiftOffer[];
  requests: AdminGiftRequest[];
  readOnly: boolean;
  onSaveOffer: (
    input: GiftOfferMutationInput,
    offerId?: string
  ) => Promise<{ error: string | null }>;
  onToggleActive: (offerId: string, currentActive: boolean) => Promise<void>;
  onMoveOffer: (offer: GiftOffer, direction: -1 | 1) => Promise<void>;
  onDeleteOffer: (offer: GiftOffer) => Promise<void>;
}

export function AdminGiftOffers({
  offers,
  requests,
  readOnly,
  onSaveOffer,
  onToggleActive,
  onMoveOffer,
  onDeleteOffer,
}: AdminGiftOffersProps) {
  const { lang, t } = useLanguage();
  const ga = t.gifts.admin;
  const gc = t.gifts.customer;

  const [modalState, setModalState] = useState<{
    open: boolean;
    editing: GiftOffer | null;
  }>({ open: false, editing: null });
  const [pendingDelete, setPendingDelete] = useState<GiftOffer | null>(null);
  const [deleting, setDeleting] = useState(false);

  const sortedOffers = useMemo(
    () => [...offers].sort((a, b) => a.sort_order - b.sort_order),
    [offers]
  );

  const requestCountByOffer = useMemo(() => {
    const counts = new Map<string, number>();
    for (const req of requests) {
      counts.set(req.gift_offer_id, (counts.get(req.gift_offer_id) ?? 0) + 1);
    }
    return counts;
  }, [requests]);

  const nextSortOrder =
    sortedOffers.length > 0
      ? Math.max(...sortedOffers.map((o) => o.sort_order)) + 1
      : 1;

  async function handleConfirmDelete() {
    if (!pendingDelete || readOnly) return;
    setDeleting(true);
    await onDeleteOffer(pendingDelete);
    setDeleting(false);
    setPendingDelete(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-400">
          {sortedOffers.length} {ga.subTabOffers}
        </p>
        <button
          type="button"
          onClick={() => setModalState({ open: true, editing: null })}
          className="inline-flex min-h-[44px] h-11 sm:h-10 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-indigo-500 hover:to-violet-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{ga.addOfferButton}</span>
        </button>
      </div>

      {/* Mobile Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {sortedOffers.length === 0 ? (
          <div className="rounded-xl border border-slate-800/80 bg-[#101524] px-4 py-10 text-center text-xs text-slate-400">
            {ga.emptyOffers}
          </div>
        ) : (
          sortedOffers.map((offer, idx) => {
            const count = requestCountByOffer.get(offer.id) ?? 0;
            const primaryName = lang === 'ar' ? offer.name_ar : offer.name_en;
            const secondaryName = lang === 'ar' ? offer.name_en : offer.name_ar;
            const benefit = lang === 'ar' ? offer.benefit_ar : offer.benefit_en;

            return (
              <div
                key={offer.id}
                className="rounded-xl border border-slate-800/80 bg-[#101524] p-4 space-y-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-12 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-[#090C15] flex items-center justify-center">
                      {offer.resolved_image_url ? (
                        <img
                          src={offer.resolved_image_url}
                          alt={offer.name_en}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Gift
                          className="h-5 w-5 text-indigo-400/70"
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white break-words">
                        {primaryName}
                      </p>
                      <p className="text-[11px] text-slate-500 break-words">
                        {secondaryName}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => onToggleActive(offer.id, offer.is_active)}
                    className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${
                      offer.is_active
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-slate-700 bg-slate-800/60 text-slate-400'
                    }`}
                  >
                    {offer.is_active
                      ? t.admin.products.active
                      : t.admin.products.hidden}
                  </button>
                </div>

                {benefit && (
                  <p className="text-xs text-slate-300 break-words">{benefit}</p>
                )}

                <div className="grid grid-cols-3 gap-2 rounded-lg border border-slate-800/80 bg-[#090C15] p-2.5 text-[11px]">
                  <div className="min-w-0">
                    <span className="block text-slate-500 truncate">{ga.colFields}</span>
                    <span className="font-mono font-semibold text-slate-200 font-tabular">
                      {offer.form_fields.length} {ga.fieldsCountSuffix}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-slate-500 truncate">{ga.colProcessing}</span>
                    <span className="font-mono font-semibold text-slate-200 font-tabular">
                      {offer.processing_time_hours} {gc.hoursUnit}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <span className="block text-slate-500 truncate">{ga.colMaxRequests}</span>
                    <span className="font-mono font-semibold text-slate-200 font-tabular">
                      {count} /{' '}
                      {offer.max_requests !== null
                        ? offer.max_requests
                        : ga.unlimitedLabel}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <div className="inline-flex items-center gap-1 font-mono text-xs text-slate-300 font-tabular">
                    <span className="text-slate-500">{ga.colOrder}:</span>
                    <span>{offer.sort_order}</span>
                    <button
                      type="button"
                      disabled={readOnly || idx === 0}
                      onClick={() => onMoveOffer(offer, -1)}
                      aria-label={`Move ${offer.name_en} up`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={readOnly || idx === sortedOffers.length - 1}
                      onClick={() => onMoveOffer(offer, 1)}
                      aria-label={`Move ${offer.name_en} down`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-400 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setModalState({ open: true, editing: offer })}
                      aria-label={`${t.admin.products.editAction} ${offer.name_en}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-indigo-500/40 hover:text-white"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => setPendingDelete(offer)}
                      aria-label={`${t.admin.products.deleteAction} ${offer.name_en}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#090C15] text-slate-300 hover:border-rose-500/40 hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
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
              <th className="px-4 py-3 text-start font-semibold">{ga.colOffer}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colBenefit}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colFields}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colProcessing}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colMaxRequests}</th>
              <th className="px-4 py-3 text-end font-semibold">{ga.colOrder}</th>
              <th className="px-4 py-3 text-start font-semibold">{ga.colStatus}</th>
              <th className="px-4 py-3 text-end font-semibold">{ga.colActions}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {sortedOffers.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-slate-400">
                  {ga.emptyOffers}
                </td>
              </tr>
            ) : (
              sortedOffers.map((offer, idx) => {
                const count = requestCountByOffer.get(offer.id) ?? 0;
                const primaryName = lang === 'ar' ? offer.name_ar : offer.name_en;
                const secondaryName = lang === 'ar' ? offer.name_en : offer.name_ar;
                const benefit = lang === 'ar' ? offer.benefit_ar : offer.benefit_en;

                return (
                  <tr
                    key={offer.id}
                    className="transition-colors hover:bg-slate-800/30"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded border border-slate-800 bg-[#090C15] flex items-center justify-center">
                          {offer.resolved_image_url ? (
                            <img
                              src={offer.resolved_image_url}
                              alt={offer.name_en}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Gift
                              className="h-4 w-4 text-indigo-400/70"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium text-white truncate max-w-[200px]">
                            {primaryName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[200px]">
                            {secondaryName}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3 text-slate-300">
                      <div className="truncate max-w-[180px]">{benefit || '—'}</div>
                    </td>

                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap font-tabular">
                      {offer.form_fields.length} {ga.fieldsCountSuffix}
                    </td>

                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap font-tabular">
                      {offer.processing_time_hours} {gc.hoursUnit}
                    </td>

                    <td className="px-4 py-3 font-mono text-slate-300 whitespace-nowrap font-tabular">
                      {count} /{' '}
                      {offer.max_requests !== null
                        ? offer.max_requests
                        : ga.unlimitedLabel}
                    </td>

                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 font-mono text-slate-300 font-tabular">
                        <span>{offer.sort_order}</span>
                        <button
                          type="button"
                          disabled={readOnly || idx === 0}
                          onClick={() => onMoveOffer(offer, -1)}
                          aria-label={`Move ${offer.name_en} up`}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly || idx === sortedOffers.length - 1}
                          onClick={() => onMoveOffer(offer, 1)}
                          aria-label={`Move ${offer.name_en} down`}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => onToggleActive(offer.id, offer.is_active)}
                        className={`text-xs font-medium disabled:opacity-60 ${
                          offer.is_active
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {offer.is_active
                          ? t.admin.products.active
                          : t.admin.products.hidden}
                      </button>
                    </td>

                    <td className="px-4 py-3 text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setModalState({ open: true, editing: offer })
                          }
                          aria-label={`${t.admin.products.editAction} ${offer.name_en}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={readOnly}
                          onClick={() => setPendingDelete(offer)}
                          aria-label={`${t.admin.products.deleteAction} ${offer.name_en}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300 disabled:opacity-35 disabled:hover:bg-transparent"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {modalState.open && (
        <AdminGiftOfferModal
          initialOffer={modalState.editing}
          defaultSortOrder={nextSortOrder}
          readOnly={readOnly}
          onClose={() => setModalState({ open: false, editing: null })}
          onSubmit={onSaveOffer}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          title={ga.deleteOfferConfirmTitle}
          message={`${ga.deleteOfferConfirmMessage} (${
            lang === 'ar' ? pendingDelete.name_ar : pendingDelete.name_en
          })`}
          confirmLabel={t.admin.products.confirmDelete}
          cancelLabel={t.admin.products.cancel}
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => !deleting && setPendingDelete(null)}
        />
      )}
    </div>
  );
}
