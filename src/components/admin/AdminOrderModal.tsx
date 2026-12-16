import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, X } from 'lucide-react';
import { formatCurrency } from '../../config/store';
import { useLanguage } from '../../context/LanguageContext';
import {
  ORDER_STATUSES,
  type AdminOrderRecord,
  type AdminOrderUpdateInput,
  type OrderStatus,
} from '../../types/database';
import { OrderStatusLabel } from '../common/OrderStatusLabel';
import { ProductImage } from '../common/ProductImage';

interface AdminOrderModalProps {
  order: AdminOrderRecord;
  readOnly: boolean;
  adminNotesError?: string | null;
  onClose: () => void;
  onSubmit: (
    orderId: string,
    input: AdminOrderUpdateInput
  ) => Promise<{ error: string | null }>;
}

export function AdminOrderModal({
  order,
  readOnly,
  adminNotesError = null,
  onClose,
  onSubmit,
}: AdminOrderModalProps) {
  const { lang, t } = useLanguage();
  const om = t.admin.ordersManager;

  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [adminNote, setAdminNote] = useState(order.admin_note ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const notesUnavailable = Boolean(adminNotesError);

  useEffect(() => {
    setStatus(order.status);
    setAdminNote(order.admin_note ?? '');
  }, [order.id, order.status, order.admin_note]);

  const resolvedFullName =
    order.customer_full_name?.trim() ||
    order.customer_profile?.full_name?.trim() ||
    om.noProfileValue;
  const resolvedEmail = order.customer_email?.trim() || null;
  const resolvedPhone =
    order.customer_phone?.trim() ||
    order.customer_profile?.phone?.trim() ||
    om.noProfileValue;

  async function handleCopyEmail() {
    if (!resolvedEmail) return;
    try {
      await navigator.clipboard.writeText(resolvedEmail);
      setCopiedEmail(true);
      window.setTimeout(() => {
        setCopiedEmail(false);
      }, 1600);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (readOnly) {
      setError(t.admin.products.readOnlyNotice);
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);

    const initialNote = (order.admin_note ?? '').trim();
    const nextNote = adminNote.trim();
    const noteChanged = nextNote !== initialNote;

    // If internal notes failed to load from get_admin_order_notes or the note did not change,
    // omit admin_note so existing notes are preserved untouched.
    // When sending admin_note (including empty/cleared), send '' instead of null because orders.admin_note is NOT NULL.
    const payload: AdminOrderUpdateInput =
      notesUnavailable || !noteChanged
        ? { status }
        : { status, admin_note: nextNote };

    const res = await onSubmit(order.id, payload);

    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSaved(true);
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7 space-y-5 sm:space-y-6">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4">
          <div className="min-w-0 space-y-1">
            <h2 id="order-modal-title" className="text-base sm:text-lg font-bold text-white break-words">
              {om.modalTitle}: <span className="font-mono break-all">{order.order_number}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-400">
              <span>{formatDate(order.created_at)}</span>
              <span aria-hidden="true">·</span>
              <OrderStatusLabel status={order.status} />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.admin.products.cancel}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {readOnly && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-4 py-3 text-xs text-amber-200">
            {t.admin.products.readOnlyNotice}
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200 break-words">
            {error}
          </div>
        )}

        {saved && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/25 px-4 py-3 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{om.savedNotice}</span>
          </div>
        )}

        {/* Customer Info */}
        <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400">{om.customerSection}</h3>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="min-w-0">
              <p className="text-slate-500">{om.customerName}</p>
              <p className="mt-0.5 font-medium text-white break-words">{resolvedFullName}</p>
            </div>
            <div className="min-w-0">
              <p className="text-slate-500">{om.customerEmail}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                {resolvedEmail ? (
                  <>
                    <span className="font-mono text-slate-200 break-all">
                      {resolvedEmail}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label={`${om.copyButton} ${resolvedEmail}`}
                      className="inline-flex min-h-[32px] h-8 sm:h-7 items-center gap-1 rounded border border-slate-800 bg-[#101524] px-2 text-[11px] font-medium text-slate-300 hover:border-indigo-500/40 hover:text-white shrink-0"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-300">{om.copiedLabel}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{om.copyButton}</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <span className="text-slate-400">{om.noProfileValue}</span>
                )}
              </div>
            </div>
            <div className="min-w-0">
              <p className="text-slate-500">{om.customerPhone}</p>
              <p className="mt-0.5 font-mono text-slate-200 break-all">{resolvedPhone}</p>
            </div>
            <div className="min-w-0">
              <p className="text-slate-500">{om.customerId}</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400 break-all">
                {order.customer_user_id}
              </p>
            </div>
          </div>
        </div>

        {/* Ordered Items Snapshots */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-400">{om.itemsSection}</h3>
          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#090C15]">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-11 w-14 shrink-0 overflow-hidden rounded border border-slate-800">
                    <ProductImage
                      src={item.image_url}
                      alt={item.product_name_en_snapshot}
                      aspectClass="aspect-[4/3]"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white break-words">
                      {lang === 'ar'
                        ? item.product_name_ar_snapshot
                        : item.product_name_en_snapshot}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 break-words">
                      {lang === 'ar'
                        ? item.product_name_en_snapshot
                        : item.product_name_ar_snapshot}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400 font-tabular">
                      {formatCurrency(item.unit_price, item.currency)} × {item.quantity}
                    </p>
                  </div>
                </div>
                <div className="text-start sm:text-end font-mono text-xs font-semibold text-white font-tabular shrink-0">
                  {formatCurrency(item.line_total, item.currency)}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 sm:gap-6 px-1 text-xs">
            <div className="text-slate-400">
              <span>{om.subtotalLabel}: </span>
              <span className="font-mono text-slate-200 font-tabular">
                {formatCurrency(order.subtotal, order.currency)}
              </span>
            </div>
            <div className="text-slate-300">
              <span>{om.totalLabel}: </span>
              <span className="font-mono text-sm font-bold text-white font-tabular">
                {formatCurrency(order.total_amount, order.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Customer Note (Read-Only) */}
        <div className="space-y-1.5">
          <p className="text-xs font-semibold text-slate-400">{om.customerNoteLabel}</p>
          <div className="rounded-lg border border-slate-800 bg-[#090C15] p-3 text-xs leading-relaxed text-slate-300 whitespace-pre-line break-words">
            {order.customer_note || (
              <span className="text-slate-500">{om.noCustomerNote}</span>
            )}
          </div>
        </div>

        {/* Admin Status & Internal Note Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-t border-slate-800 pt-5"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="admin-order-status"
              className="block text-xs font-semibold text-slate-300"
            >
              {om.statusLabel}
            </label>
            <select
              id="admin-order-status"
              disabled={readOnly || saving}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as OrderStatus);
                setSaved(false);
              }}
              className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-60"
            >
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t.orderStatuses[st]} ({st})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-order-note"
              className="block text-xs font-semibold text-slate-300"
            >
              {om.adminNoteLabel}
            </label>
            {adminNotesError && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-200 break-words">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span>{adminNotesError}</span>
              </div>
            )}
            <textarea
              id="admin-order-note"
              rows={3}
              disabled={readOnly || saving || notesUnavailable}
              value={adminNote}
              onChange={(e) => {
                setAdminNote(e.target.value);
                setSaved(false);
              }}
              placeholder={om.adminNotePlaceholder}
              className="w-full rounded-lg border border-slate-800 bg-[#090C15] p-3 text-base sm:text-xs text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 sm:gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg border border-slate-700 px-4 text-xs font-semibold text-slate-300 hover:text-white"
            >
              {t.admin.products.cancel}
            </button>
            <button
              type="submit"
              disabled={saving || readOnly}
              className="min-h-[44px] h-11 sm:h-10 w-full sm:w-auto rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50"
            >
              {saving ? om.saving : om.saveChanges}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
