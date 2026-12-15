import { useLanguage } from '../../context/LanguageContext';
import type { GiftRequestStatus } from '../../types/database';

const STATUS_STYLE: Record<GiftRequestStatus, string> = {
  pending: 'text-amber-300',
  processing: 'text-violet-300',
  invitation_sent: 'text-sky-300',
  activated: 'text-emerald-400',
  rejected: 'text-rose-400',
};

const STATUS_DOT: Record<GiftRequestStatus, string> = {
  pending: 'bg-amber-400',
  processing: 'bg-violet-400',
  invitation_sent: 'bg-sky-400',
  activated: 'bg-emerald-400',
  rejected: 'bg-rose-400',
};

interface GiftStatusLabelProps {
  status: GiftRequestStatus;
  showCustomerDescription?: boolean;
}

export function GiftStatusLabel({
  status,
  showCustomerDescription = false,
}: GiftStatusLabelProps) {
  const { t } = useLanguage();
  const label = showCustomerDescription
    ? t.giftStatuses.customer[status]
    : t.giftStatuses.short[status];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${STATUS_STYLE[status]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[status]}`}
      />
      <span>{label}</span>
    </span>
  );
}
