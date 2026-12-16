import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { validateGiftRequestData } from '../../lib/giftValidation';
import {
  createCustomerGiftRequest,
  type GiftRequestErrorCode,
} from '../../services/giftService';
import type { CustomerGiftRequest, GiftOffer } from '../../types/database';

interface GiftRequestFormProps {
  offer: GiftOffer;
  onSuccess: (created: CustomerGiftRequest) => void | Promise<void>;
}

export function GiftRequestForm({ offer, onSuccess }: GiftRequestFormProps) {
  const { lang, t } = useLanguage();
  const gc = t.gifts.customer;

  const [values, setValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of offer.form_fields) {
      initial[field.key] = '';
    }
    return initial;
  });
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, 'required' | 'invalid_email' | 'too_long'>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  function mapErrorCodeToMessage(
    code: GiftRequestErrorCode | null,
    fallback: string | null
  ): string {
    switch (code) {
      case 'already_requested':
        return gc.alreadyRequestedError;
      case 'max_requests_reached':
        return gc.maxRequestsReachedError;
      case 'offer_inactive':
        return gc.offerInactiveError;
      case 'email_not_confirmed':
        return gc.confirmEmailRequiredError;
      case 'invalid_fields':
        return gc.genericSubmitError;
      default:
        return fallback || gc.genericSubmitError;
    }
  }

  function getFieldErrorText(
    errType: 'required' | 'invalid_email' | 'too_long'
  ): string {
    if (errType === 'required') return gc.requiredFieldError;
    if (errType === 'invalid_email') return gc.invalidEmailFieldError;
    return gc.fieldTooLongError;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const check = validateGiftRequestData(offer.form_fields, values);
    if (!check.valid) {
      setFieldErrors(check.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    const res = await createCustomerGiftRequest(offer, check.sanitized);
    setSubmitting(false);

    if (res.error || !res.data) {
      setSubmitError(mapErrorCodeToMessage(res.errorCode, res.error));
      return;
    }

    await onSuccess(res.data);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <h3 className="text-sm font-semibold text-white">
        {gc.requestFormHeading}
      </h3>

      {submitError && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
          {submitError}
        </div>
      )}

      {offer.form_fields.length > 0 && (
        <div className="space-y-4">
          {offer.form_fields.map((field) => {
            const label = lang === 'ar' ? field.label_ar : field.label_en;
            const placeholder =
              lang === 'ar' ? field.placeholder_ar : field.placeholder_en;
            const errType = fieldErrors[field.key];
            const inputId = `gift-field-${offer.id}-${field.key}`;

            return (
              <div key={field.key} className="space-y-1.5">
                <label
                  htmlFor={inputId}
                  className="block text-xs font-semibold text-slate-300"
                >
                  <span>{label}</span>
                  {field.required && (
                    <span className="ms-1 text-rose-400" aria-hidden="true">
                      *
                    </span>
                  )}
                </label>

                <input
                  id={inputId}
                  type={field.type === 'email' ? 'email' : 'text'}
                  required={field.required}
                  dir={field.type === 'email' ? 'ltr' : undefined}
                  value={values[field.key] ?? ''}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setValues((prev) => ({ ...prev, [field.key]: nextVal }));
                    if (fieldErrors[field.key]) {
                      setFieldErrors((prev) => {
                        const copy = { ...prev };
                        delete copy[field.key];
                        return copy;
                      });
                    }
                    if (submitError) setSubmitError(null);
                  }}
                  placeholder={placeholder}
                  aria-invalid={Boolean(errType)}
                  className={`h-11 w-full rounded-lg border bg-[#090C15] px-3.5 text-base sm:text-sm text-white placeholder:text-slate-600 focus:outline-none ${
                    errType
                      ? 'border-rose-500/60 focus:border-rose-400'
                      : 'border-slate-800 focus:border-indigo-500'
                  }`}
                />

                {errType && (
                  <p className="text-xs text-rose-300">
                    {getFieldErrorText(errType)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="pt-1">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[44px] h-11 w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white transition-all hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
        >
          <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {submitting ? gc.submittingRequest : gc.submitRequestButton}
          </span>
        </button>
      </div>
    </form>
  );
}
