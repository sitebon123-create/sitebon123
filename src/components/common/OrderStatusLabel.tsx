import { useLanguage } from '../../context/LanguageContext';
import type { OrderStatus } from '../../types/database';

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_confirmation: 'text-amber-300',
  awaiting_payment: 'text-sky-300',
  payment_submitted: 'text-indigo-300',
  paid: 'text-emerald-300',
  processing: 'text-violet-300',
  fulfilled: 'text-emerald-400',
  cancelled: 'text-slate-400',
  rejected: 'text-rose-400',
};

const STATUS_DOT: Record<OrderStatus, string> = {
  pending_confirmation: 'bg-amber-400',
  awaiting_payment: 'bg-sky-400',
  payment_submitted: 'bg-indigo-400',
  paid: 'bg-emerald-400',
  processing: 'bg-violet-400',
  fulfilled: 'bg-emerald-400',
  cancelled: 'bg-slate-500',
  rejected: 'bg-rose-400',
};

interface OrderStatusLabelProps {
  status: OrderStatus;
}

export function OrderStatusLabel({ status }: OrderStatusLabelProps) {
  const { t } = useLanguage();
  const label = t.orderStatuses[status] ?? status;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${STATUS_STYLE[status]}`}>
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[status]}`}
      />
      <span>{label}</span>
    </span>
  );
}
