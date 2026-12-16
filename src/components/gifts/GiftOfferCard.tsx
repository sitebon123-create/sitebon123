import { useState } from 'react';
import { Clock, Gift, Sparkles } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import type { CustomerGiftRequest, GiftOffer } from '../../types/database';
import { GiftStatusLabel } from '../common/GiftStatusLabel';

interface GiftOfferCardProps {
  offer: GiftOffer;
  existingRequest?: CustomerGiftRequest | null;
  onSelect: (offer: GiftOffer) => void;
}

export function GiftOfferCard({
  offer,
  existingRequest = null,
  onSelect,
}: GiftOfferCardProps) {
  const { lang, t } = useLanguage();
  const gc = t.gifts.customer;
  const [imgError, setImgError] = useState(false);

  const name = lang === 'ar' ? offer.name_ar : offer.name_en;
  const benefit = lang === 'ar' ? offer.benefit_ar : offer.benefit_en;
  const description =
    lang === 'ar' ? offer.description_ar : offer.description_en;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-[#101524] transition-colors duration-200 hover:border-indigo-500/40">
      {/* Visual header */}
      <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-slate-800/80 bg-gradient-to-br from-[#12182C] via-[#151B36] to-[#0B0F1A] flex items-center justify-center">
        {offer.resolved_image_url && !imgError ? (
          <img
            src={offer.resolved_image_url}
            alt={name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex flex-col items-center gap-2 text-indigo-400/75">
            <Gift className="h-10 w-10" aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Body */}
      <div className="flex min-w-0 flex-1 flex-col p-4 sm:p-5 space-y-4">
        <div className="space-y-2 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold text-white leading-snug break-words">
              {name}
            </h3>
          </div>

          {benefit && (
            <div className="flex items-center gap-1.5 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">{benefit}</span>
            </div>
          )}

          {description && (
            <p className="text-xs leading-relaxed text-slate-400 line-clamp-3 break-words">
              {description}
            </p>
          )}
        </div>

        <div className="mt-auto space-y-3 border-t border-slate-800/80 pt-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              <span>{gc.processingTimeLabel}</span>
            </span>
            <span className="font-mono font-semibold text-slate-200 font-tabular shrink-0">
              {offer.processing_time_hours} {gc.hoursUnit}
            </span>
          </div>

          {existingRequest ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#090C15] px-3 py-2">
                <span className="text-[11px] font-medium text-slate-400">
                  {gc.alreadyRequestedBadge}
                </span>
                <GiftStatusLabel status={existingRequest.status} />
              </div>
              <button
                type="button"
                onClick={() => onSelect(offer)}
                className="inline-flex min-h-[44px] h-11 sm:h-10 w-full items-center justify-center rounded-lg border border-slate-700 bg-[#151C30] px-4 text-xs font-semibold text-white transition-colors hover:border-indigo-500/50 hover:bg-[#1B243D]"
              >
                {gc.viewMyRequestButton}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSelect(offer)}
              className="inline-flex min-h-[44px] h-11 sm:h-10 w-full items-center justify-center rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500"
            >
              {gc.requestGiftButton}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
