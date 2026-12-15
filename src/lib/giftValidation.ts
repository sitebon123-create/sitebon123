import type { GiftFormField, GiftFormFieldType } from '../types/database';

const FIELD_KEY_REGEX = /^[a-z][a-z0-9_]{0,49}$/;
const STANDARD_EMAIL_REGEX =
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;

export function formatGiftRequestReference(requestId: string): string {
  const clean = requestId.replace(/-/g, '').slice(0, 8).toUpperCase();
  return clean ? `GFT-${clean}` : requestId;
}

/**
 * Generates a safe snake_case field key from an English label or user input.
 */
export function slugifyGiftFieldKey(input: string): string {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_{2,}/g, '_');

  if (!normalized) return '';
  if (/^[0-9]/.test(normalized)) {
    return `field_${normalized}`.slice(0, 50);
  }
  return normalized.slice(0, 50);
}

/**
 * Validates that an image URL or storage path does not use unsafe schemes
 * (`javascript:`, `data:`, `vbscript:`).
 */
export function isSafeGiftImageUrl(value: string | null | undefined): boolean {
  if (!value || !value.trim()) return true;
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();

  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return false;
  }

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  // Relative Supabase storage path inside `product-images` bucket (e.g., `gifts/...`)
  return !trimmed.includes('..') && !trimmed.includes('://');
}

/**
 * Safely parses raw JSONB `form_fields` from Supabase into typed `GiftFormField[]`.
 */
export function parseGiftFormFields(raw: unknown): GiftFormField[] {
  if (!Array.isArray(raw)) return [];

  const parsed: GiftFormField[] = [];
  const seenKeys = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const key = typeof rec.key === 'string' ? rec.key.trim() : '';
    if (!key || !FIELD_KEY_REGEX.test(key) || seenKeys.has(key)) continue;

    const rawType = typeof rec.type === 'string' ? rec.type.trim().toLowerCase() : 'text';
    const type: GiftFormFieldType = rawType === 'email' ? 'email' : 'text';

    seenKeys.add(key);
    parsed.push({
      key,
      label_ar: typeof rec.label_ar === 'string' ? rec.label_ar.trim() : key,
      label_en: typeof rec.label_en === 'string' ? rec.label_en.trim() : key,
      type,
      required: Boolean(rec.required),
      placeholder_ar:
        typeof rec.placeholder_ar === 'string' ? rec.placeholder_ar.trim() : '',
      placeholder_en:
        typeof rec.placeholder_en === 'string' ? rec.placeholder_en.trim() : '',
    });
  }

  return parsed;
}

/**
 * Safely parses raw JSONB `request_data` from Supabase into `Record<string, string>`.
 */
export function parseGiftRequestData(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof val === 'string') {
      result[key] = val;
    } else if (val !== null && val !== undefined) {
      result[key] = String(val);
    }
  }
  return result;
}

export interface ValidateFormFieldsResult {
  valid: boolean;
  sanitized: GiftFormField[];
  error: string | null;
}

/**
 * Validates admin-defined dynamic form fields before saving a gift offer.
 */
export function validateGiftFormFieldsDefinition(
  fields: GiftFormField[]
): ValidateFormFieldsResult {
  const sanitized: GiftFormField[] = [];
  const seen = new Set<string>();

  for (let idx = 0; idx < fields.length; idx += 1) {
    const field = fields[idx];
    const key = field.key.trim().toLowerCase();
    const labelEn = field.label_en.trim();
    const labelAr = field.label_ar.trim();
    const type: GiftFormFieldType = field.type === 'email' ? 'email' : 'text';

    if (!key || !FIELD_KEY_REGEX.test(key)) {
      return {
        valid: false,
        sanitized: [],
        error: `Field #${idx + 1}: key must start with a lowercase letter and contain only lowercase letters, numbers, and underscores.`,
      };
    }

    if (seen.has(key)) {
      return {
        valid: false,
        sanitized: [],
        error: `Duplicate form field key: "${key}". Each field key must be unique.`,
      };
    }

    if (!labelEn || !labelAr) {
      return {
        valid: false,
        sanitized: [],
        error: `Field "${key}": both Arabic and English labels are required.`,
      };
    }

    seen.add(key);
    sanitized.push({
      key,
      label_ar: labelAr,
      label_en: labelEn,
      type,
      required: Boolean(field.required),
      placeholder_ar: field.placeholder_ar.trim(),
      placeholder_en: field.placeholder_en.trim(),
    });
  }

  return { valid: true, sanitized, error: null };
}

export interface ValidateRequestDataResult {
  valid: boolean;
  sanitized: Record<string, string>;
  fieldErrors: Record<string, 'required' | 'invalid_email' | 'too_long'>;
  unexpectedKeys: string[];
}

/**
 * Validates customer-submitted `request_data` against an offer's `form_fields`.
 * Mirrors the server-side validation inside `public.create_gift_request`.
 */
export function validateGiftRequestData(
  formFields: GiftFormField[],
  submittedData: Record<string, string>
): ValidateRequestDataResult {
  const allowedKeys = new Set(formFields.map((f) => f.key));
  const unexpectedKeys = Object.keys(submittedData).filter(
    (k) => !allowedKeys.has(k)
  );

  const sanitized: Record<string, string> = {};
  const fieldErrors: Record<string, 'required' | 'invalid_email' | 'too_long'> = {};

  for (const field of formFields) {
    const rawVal = submittedData[field.key] ?? '';
    let value = typeof rawVal === 'string' ? rawVal.trim() : '';

    if (field.required && !value) {
      fieldErrors[field.key] = 'required';
      continue;
    }

    if (!value) {
      continue;
    }

    if (field.type === 'email') {
      value = value.toLowerCase();
      if (value.length > 320 || !STANDARD_EMAIL_REGEX.test(value)) {
        fieldErrors[field.key] = 'invalid_email';
        continue;
      }
    } else if (value.length > 500) {
      fieldErrors[field.key] = 'too_long';
      continue;
    }

    sanitized[field.key] = value;
  }

  return {
    valid:
      unexpectedKeys.length === 0 && Object.keys(fieldErrors).length === 0,
    sanitized,
    fieldErrors,
    unexpectedKeys,
  };
}
