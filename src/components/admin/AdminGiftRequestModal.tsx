import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, Check, CheckCircle2, Copy, X } from 'lucide-react';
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

interface AdminGiftRequestModalProps {
  request: AdminGiftRequest;
  offer?: GiftOffer | null;
  readOnly: boolean;
  adminNotesError?: string | null;
  onClose: () => void;
  onSubmit: (
    requestId: string,
    input: AdminGiftRequestUpdateInput
  ) => Promise<{ error: string | null }>;
}

export function AdminGiftRequestModal({
  request,
  offer = null,
  readOnly,
  adminNotesError = null,
  onClose,
  onSubmit,
}: AdminGiftRequestModalProps) {
  const { lang, t } = useLanguage();
  const ga = t.gifts.admin;

  const [status, setStatus] = useState<GiftRequestStatus>(request.status);
  const [adminNote, setAdminNote] = useState(request.admin_note ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const notesUnavailable = Boolean(adminNotesError);

  useEffect(() => {
    setStatus(request.status);
    setAdminNote(request.admin_note ?? '');
  }, [request.id, request.status, request.admin_note]);

  async function handleCopy(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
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

    // Preserve existing internal note if get_admin_gift_request_notes RPC is unavailable
    const payload: AdminGiftRequestUpdateInput = notesUnavailable
      ? { status }
      : { status, admin_note: adminNote.trim() || null };

    const res = await onSubmit(request.id, payload);
    setSaving(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setSaved(true);
  }

  function formatDate(iso: string | null): string {
    if (!iso) return ga.notYetLabel;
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

  function resolveFieldLabel(fieldKey: string): string {
    const matched = offer?.form_fields.find((f) => f.key === fieldKey);
    if (!matched) return fieldKey;
    return lang === 'ar' ? matched.label_ar : matched.label_en;
  }

  const refCode = formatGiftRequestReference(request.id);
  const requestEntries = Object.entries(request.request_data);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-request-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2.5 sm:p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-2xl border border-slate-800 bg-[#101524] p-4 sm:p-7 space-y-5 sm:space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 sm:gap-4 border-b border-slate-800 pb-4">
          <div className="min-w-0 space-y-1">
            <h2
              id="gift-request-modal-title"
              className="text-base sm:text-lg font-bold text-white break-words"
            >
              {ga.requestModalTitle}:{' '}
              <span className="font-mono text-indigo-300 break-all">{refCode}</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs text-slate-400">
              <span className="break-words">
                {lang === 'ar'
                  ? request.gift_name_ar_snapshot
                  : request.gift_name_en_snapshot}
              </span>
              <span aria-hidden="true">·</span>
              <GiftStatusLabel status={request.status} />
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
            <span>{ga.requestSavedNotice}</span>
          </div>
        )}

        {/* Customer Info */}
        <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400">
            {ga.customerSection}
          </h3>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div className="min-w-0">
              <p className="text-slate-500">{t.admin.ordersManager.customerName}</p>
              <p className="mt-0.5 font-medium text-white break-words">
                {request.customer_profile?.full_name ||
                  t.admin.ordersManager.noProfileValue}
              </p>
              {request.customer_profile?.phone && (
                <p className="mt-0.5 font-mono text-[11px] text-slate-400 break-all">
                  {request.customer_profile.phone}
                </p>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-slate-500">{ga.colAccountEmail}</p>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-slate-200 break-all">
                  {request.account_email}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy('account_email', request.account_email)
                  }
                  aria-label={`${ga.copyButton} ${request.account_email}`}
                  className="inline-flex min-h-[32px] h-8 sm:h-7 items-center gap-1 rounded border border-slate-800 bg-[#101524] px-2 text-[11px] font-medium text-slate-300 hover:border-indigo-500/40 hover:text-white shrink-0"
                >
                  {copiedKey === 'account_email' ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">{ga.copiedLabel}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" aria-hidden="true" />
                      <span>{ga.copyButton}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-slate-500">{t.admin.ordersManager.customerId}</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400 break-all">
                {request.user_id}
              </p>
            </div>
          </div>
        </div>

        {/* Submitted Request Data */}
        <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400">
            {ga.submittedDataSection}
          </h3>
          {requestEntries.length === 0 ? (
            <p className="text-xs text-slate-500">{ga.noSubmittedData}</p>
          ) : (
            <div className="divide-y divide-slate-800/80">
              {requestEntries.map(([key, value]) => {
                const copyId = `field_${key}`;
                return (
                  <div
                    key={key}
                    className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] text-slate-500 break-words">
                        {resolveFieldLabel(key)}{' '}
                        <span className="font-mono text-[10px] text-slate-600">
                          ({key})
                        </span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs text-white break-all">
                        {value}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(copyId, value)}
                      aria-label={`${ga.copyButton} ${value}`}
                      className="inline-flex min-h-[36px] h-9 sm:h-7 items-center gap-1.5 self-start sm:self-center rounded-md border border-slate-800 bg-[#101524] px-2.5 text-[11px] font-medium text-slate-300 hover:border-indigo-500/40 hover:text-white shrink-0"
                    >
                      {copiedKey === copyId ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                          <span className="text-emerald-300">{ga.copiedLabel}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{ga.copyButton}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Status Timeline Timestamps */}
        <div className="rounded-xl border border-slate-800 bg-[#090C15] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-slate-400">
            {ga.timestampsSection}
          </h3>
          <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-[11px] text-slate-500">{ga.createdAtLabel}</p>
              <p className="mt-0.5 text-slate-200">{formatDate(request.created_at)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{ga.updatedAtLabel}</p>
              <p className="mt-0.5 text-slate-200">{formatDate(request.updated_at)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{ga.processedAtLabel}</p>
              <p className="mt-0.5 text-slate-200">{formatDate(request.processed_at)}</p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{ga.invitationSentAtLabel}</p>
              <p className="mt-0.5 text-slate-200">
                {formatDate(request.invitation_sent_at)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">{ga.activatedAtLabel}</p>
              <p className="mt-0.5 text-slate-200">{formatDate(request.activated_at)}</p>
            </div>
          </div>
        </div>

        {/* Status & Internal Admin Note Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 border-t border-slate-800 pt-5"
        >
          <div className="space-y-1.5">
            <label
              htmlFor="admin-gift-request-status"
              className="block text-xs font-semibold text-slate-300"
            >
              {ga.colRequestStatus}
            </label>
            <select
              id="admin-gift-request-status"
              disabled={readOnly || saving}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as GiftRequestStatus);
                setSaved(false);
              }}
              className="h-11 sm:h-10 w-full rounded-lg border border-slate-800 bg-[#090C15] px-3 text-base sm:text-sm text-white focus:border-indigo-500 focus:outline-none disabled:opacity-60"
            >
              {GIFT_REQUEST_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t.giftStatuses.short[st]} ({st})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="admin-gift-request-note"
              className="block text-xs font-semibold text-slate-300"
            >
              {ga.adminNoteLabel}
            </label>
            {adminNotesError && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-950/25 px-3.5 py-2.5 text-xs text-amber-200 break-words">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-400"
                  aria-hidden="true"
                />
                <span>{adminNotesError}</span>
              </div>
            )}
            <textarea
              id="admin-gift-request-note"
              rows={3}
              disabled={readOnly || saving || notesUnavailable}
              value={adminNote}
              onChange={(e) => {
                setAdminNote(e.target.value);
                setSaved(false);
              }}
              placeholder={ga.adminNotePlaceholder}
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
              {saving ? ga.savingRequest : ga.saveRequestButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
