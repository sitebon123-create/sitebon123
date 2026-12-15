import type { User } from '@supabase/supabase-js';

export type GmailValidationErrorCode =
  | 'empty'
  | 'invalid_format'
  | 'non_gmail_domain';

export type GmailNormalizationResult =
  | {
      ok: true;
      normalizedEmail: string;
      wasTransformed: boolean;
    }
  | {
      ok: false;
      code: GmailValidationErrorCode;
    };

const CANONICAL_GMAIL_REGEX = /^[a-z0-9]{1,64}@gmail\.com$/;
const GMAIL_BASE_LOCAL_REGEX = /^[a-z0-9](?:[a-z0-9.]*[a-z0-9])?$/;
const GMAIL_PLUS_TAG_REGEX = /^[a-z0-9._+-]+$/;

/**
 * Unified Gmail validation and normalization for customer registration,
 * sign-in, password reset, and confirmation resend.
 *
 * Rules:
 * 1. Trims leading/trailing whitespace and lowercases the entire address.
 * 2. Accepts strictly `@gmail.com` (rejects Outlook, Yahoo, googlemail, etc.).
 * 3. Strips any `+alias` suffix from the local part before `@gmail.com`.
 * 4. Removes all `.` characters from the local part before `@gmail.com`.
 *
 * Example:
 *   `First.Last+Shop@Gmail.com` -> `firstlast@gmail.com`
 */
export function normalizeGmailAddress(rawEmail: string): GmailNormalizationResult {
  const cleaned = rawEmail.trim().toLowerCase();

  if (!cleaned) {
    return { ok: false, code: 'empty' };
  }

  // Reject any internal whitespace or control characters
  if (/\s/.test(cleaned)) {
    return { ok: false, code: 'invalid_format' };
  }

  const parts = cleaned.split('@');
  if (parts.length !== 2) {
    return { ok: false, code: 'invalid_format' };
  }

  const [rawLocal, domain] = parts;
  if (!rawLocal || !domain) {
    return { ok: false, code: 'invalid_format' };
  }

  // Strictly enforce @gmail.com only
  if (domain !== 'gmail.com') {
    return { ok: false, code: 'non_gmail_domain' };
  }

  // Strip optional +tag alias from local part
  const plusIndex = rawLocal.indexOf('+');
  const baseLocal = plusIndex === -1 ? rawLocal : rawLocal.slice(0, plusIndex);
  const plusTag = plusIndex === -1 ? null : rawLocal.slice(plusIndex + 1);

  if (
    !baseLocal ||
    baseLocal.includes('..') ||
    !GMAIL_BASE_LOCAL_REGEX.test(baseLocal)
  ) {
    return { ok: false, code: 'invalid_format' };
  }

  if (plusTag !== null && (!plusTag || !GMAIL_PLUS_TAG_REGEX.test(plusTag))) {
    return { ok: false, code: 'invalid_format' };
  }

  // Remove all dots from Gmail username
  const canonicalLocal = baseLocal.replace(/\./g, '');
  const normalizedEmail = `${canonicalLocal}@gmail.com`;

  if (!CANONICAL_GMAIL_REGEX.test(normalizedEmail)) {
    return { ok: false, code: 'invalid_format' };
  }

  return {
    ok: true,
    normalizedEmail,
    wasTransformed: normalizedEmail !== cleaned,
  };
}

/**
 * Checks whether an email string is already strictly in canonical Gmail format
 * (matching the server-side Supabase Before User Created Hook validation rule).
 */
export function isCanonicalGmailEmail(email: string): boolean {
  if (!email || email !== email.trim().toLowerCase()) {
    return false;
  }
  return CANONICAL_GMAIL_REGEX.test(email);
}

/**
 * Verifies whether a Supabase Auth user has confirmed their email address.
 */
export function isUserEmailConfirmed(user: User | null | undefined): boolean {
  if (!user) return false;
  const legacyConfirmedAt = (user as User & { confirmed_at?: string | null }).confirmed_at;
  return Boolean(user.email_confirmed_at || legacyConfirmedAt);
}
