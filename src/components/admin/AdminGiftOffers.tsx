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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          {sortedOffers.length} {ga.subTabOffers}
        </p>
        <button
          type="button"
          onClick={() => setModalState({ open: true, editing: null })}
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-indigo-500 hover:to-violet-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{ga.addOfferButton}</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-[#101524]">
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
