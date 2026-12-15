import {
  isSafeGiftImageUrl,
  parseGiftFormFields,
  parseGiftRequestData,
  validateGiftFormFieldsDefinition,
  validateGiftRequestData,
} from '../lib/giftValidation';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import {
  isValidGiftRequestStatus,
  type AdminGiftRequest,
  type AdminGiftRequestUpdateInput,
  type CustomerGiftRequest,
  type CustomerProfile,
  type GiftOffer,
  type GiftOfferMutationInput,
  type GiftRequestStatus,
} from '../types/database';
import type { Json } from '../types/supabase';
import {
  deleteProductImage,
  getProductImagePublicUrl,
} from './storageService';

export interface AdminGiftCenterData {
  offers: GiftOffer[];
  requests: AdminGiftRequest[];
  adminNotesError: string | null;
}

export type GiftRequestErrorCode =
  | 'already_requested'
  | 'max_requests_reached'
  | 'offer_inactive'
  | 'email_not_confirmed'
  | 'invalid_fields'
  | 'not_authenticated'
  | 'not_configured'
  | 'unknown';

export interface CreateGiftRequestResult {
  data: CustomerGiftRequest | null;
  error: string | null;
  errorCode: GiftRequestErrorCode | null;
}

/**
 * Resolves a stored gift offer `image_url` (either an absolute HTTP(S) URL
 * or a Supabase Storage object path inside `product-images`) safely.
 */
export function resolveGiftImageUrl(rawUrl?: string | null): string | null {
  if (!rawUrl || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  if (!isSafeGiftImageUrl(trimmed)) return null;

  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  return getProductImagePublicUrl(trimmed);
}

function normalizeGiftOfferRow(row: Record<string, unknown>): GiftOffer {
  const rawImageUrl =
    typeof row.image_url === 'string' && row.image_url.trim()
      ? row.image_url.trim()
      : null;

  const processingHours = Number(row.processing_time_hours ?? 72);
  const maxReqRaw = row.max_requests;
  const parsedMaxReq =
    maxReqRaw === null || maxReqRaw === undefined
      ? null
      : Math.max(1, Math.floor(Number(maxReqRaw)));

  return {
    id: String(row.id),
    name_ar: String(row.name_ar ?? ''),
    name_en: String(row.name_en ?? ''),
    description_ar: String(row.description_ar ?? ''),
    description_en: String(row.description_en ?? ''),
    benefit_ar: String(row.benefit_ar ?? ''),
    benefit_en: String(row.benefit_en ?? ''),
    image_url: rawImageUrl,
    resolved_image_url: resolveGiftImageUrl(rawImageUrl),
    form_fields: parseGiftFormFields(row.form_fields),
    processing_time_hours:
      Number.isFinite(processingHours) && processingHours >= 1
        ? Math.floor(processingHours)
        : 72,
    max_requests: parsedMaxReq,
    is_active: Boolean(row.is_active),
    sort_order: Number(row.sort_order ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
  };
}

function normalizeGiftStatus(raw: unknown): GiftRequestStatus {
  const val = String(raw ?? 'pending').trim();
  return isValidGiftRequestStatus(val) ? val : 'pending';
}

function normalizeCustomerGiftRequestRow(
  row: Record<string, unknown>
): CustomerGiftRequest {
  return {
    id: String(row.id),
    gift_offer_id: String(row.gift_offer_id),
    user_id: String(row.user_id),
    account_email: String(row.account_email ?? ''),
    gift_name_ar_snapshot: String(row.gift_name_ar_snapshot ?? ''),
    gift_name_en_snapshot: String(row.gift_name_en_snapshot ?? ''),
    request_data: parseGiftRequestData(row.request_data),
    status: normalizeGiftStatus(row.status),
    created_at: String(row.created_at ?? new Date().toISOString()),
    updated_at: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
    processed_at: typeof row.processed_at === 'string' ? row.processed_at : null,
    invitation_sent_at:
      typeof row.invitation_sent_at === 'string' ? row.invitation_sent_at : null,
    activated_at: typeof row.activated_at === 'string' ? row.activated_at : null,
  };
}

function classifyGiftRequestRpcError(
  code?: string | null,
  message?: string | null
): GiftRequestErrorCode {
  const lower = (message || '').toLowerCase();
  if (
    code === '23505' ||
    lower.includes('already requested') ||
    lower.includes('duplicate')
  ) {
    return 'already_requested';
  }
  if (lower.includes('maximum number of requests')) {
    return 'max_requests_reached';
  }
  if (lower.includes('inactive') || lower.includes('not found')) {
    return 'offer_inactive';
  }
  if (lower.includes('confirm your email')) {
    return 'email_not_confirmed';
  }
  if (
    code === '22023' ||
    lower.includes('required field') ||
    lower.includes('invalid email') ||
    lower.includes('unexpected form field')
  ) {
    return 'invalid_fields';
  }
  if (code === '42501' || lower.includes('authentication required')) {
    return 'not_authenticated';
  }
  return 'unknown';
}

/* ============================================================================
 * Customer Gift Center Queries & Secure RPC Submission
 * ========================================================================== */

/**
 * Fetches currently active gift offers (RLS enforces `is_active = true` for customers).
 */
export async function getActiveGiftOffers(): Promise<{
  data: GiftOffer[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: [],
      error: 'Supabase is not configured.',
    };
  }

  try {
    const { data, error } = await supabase
      .from('gift_offers')
      .select(
        'id, name_ar, name_en, description_ar, description_en, benefit_ar, benefit_en, image_url, form_fields, processing_time_hours, max_requests, is_active, sort_order, created_at, updated_at'
      )
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: [],
        error: formatSupabaseError(error, 'Failed to load available gift offers.'),
      };
    }

    const offers = (data ?? []).map((row) =>
      normalizeGiftOfferRow(row as unknown as Record<string, unknown>)
    );

    return { data: offers, error: null };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Network error loading gift offers.',
    };
  }
}

/**
 * Fetches the authenticated customer's own gift requests.
 * NEVER selects or receives `admin_note`.
 */
export async function getMyGiftRequests(): Promise<{
  data: CustomerGiftRequest[];
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: [],
      error: 'Supabase is not configured.',
    };
  }

  try {
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return {
        data: [],
        error: 'Your session has expired. Please sign in again.',
      };
    }

    // Explicitly scope by authenticated user.id and exclude admin_note
    const { data, error } = await supabase
      .from('gift_requests')
      .select(
        'id, gift_offer_id, user_id, account_email, gift_name_ar_snapshot, gift_name_en_snapshot, request_data, status, created_at, updated_at, processed_at, invitation_sent_at, activated_at'
      )
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      return {
        data: [],
        error: formatSupabaseError(error, 'Failed to load your gift requests.'),
      };
    }

    const requests = (data ?? []).map((row) =>
      normalizeCustomerGiftRequestRow(row as unknown as Record<string, unknown>)
    );

    return { data: requests, error: null };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Network error loading gift requests.',
    };
  }
}

/**
 * Submits a customer gift request exclusively through the secure `create_gift_request` RPC.
 * Never trusts user_id, account_email, or status from the client.
 */
export async function createCustomerGiftRequest(
  offer: GiftOffer,
  submittedData: Record<string, string>
): Promise<CreateGiftRequestResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: 'Supabase is not configured.',
      errorCode: 'not_configured',
    };
  }

  if (!offer.is_active) {
    return {
      data: null,
      error: 'This gift offer is not currently active.',
      errorCode: 'offer_inactive',
    };
  }

  const validation = validateGiftRequestData(offer.form_fields, submittedData);
  if (!validation.valid) {
    return {
      data: null,
      error: 'Please check the required gift form fields and try again.',
      errorCode: 'invalid_fields',
    };
  }

  try {
    const {
      data: { session },
      error: sessionErr,
    } = await supabase.auth.getSession();

    if (sessionErr || !session?.user) {
      return {
        data: null,
        error: 'You must be signed in to request a gift.',
        errorCode: 'not_authenticated',
      };
    }

    const { data, error } = await supabase.rpc('create_gift_request', {
      p_gift_offer_id: offer.id,
      p_request_data: validation.sanitized as Json,
    });

    if (error) {
      const errorCode = classifyGiftRequestRpcError(error.code, error.message);
      return {
        data: null,
        error: formatSupabaseError(error, 'Unable to submit gift request.'),
        errorCode,
      };
    }

    const rawRow = (Array.isArray(data) ? data[0] : data) as
      | Record<string, unknown>
      | null
      | undefined;

    if (!rawRow || typeof rawRow !== 'object') {
      return {
        data: null,
        error: 'Gift request was submitted, but confirmation details could not be read.',
        errorCode: 'unknown',
      };
    }

    return {
      data: normalizeCustomerGiftRequestRow(rawRow),
      error: null,
      errorCode: null,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error submitting gift request.',
      errorCode: 'unknown',
    };
  }
}

/* ============================================================================
 * Admin Gift Center Queries & Mutations (Verified admin_users / public.is_admin())
 * ========================================================================== */

/**
 * Loads internal `admin_note` values for gift requests exclusively via the
 * admin-only `get_admin_gift_request_notes` RPC.
 */
export async function getAdminGiftRequestNotes(): Promise<{
  notesByRequestId: Map<string, string | null>;
  error: string | null;
}> {
  const notesByRequestId = new Map<string, string | null>();

  if (!isSupabaseConfigured || !supabase) {
    return {
      notesByRequestId,
      error: 'Supabase is not configured.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('get_admin_gift_request_notes');

    if (error) {
      const code = error.code ?? '';
      const msg = error.message ?? '';
      if (
        code === 'PGRST202' ||
        code === '42883' ||
        /could not find the function|does not exist/i.test(msg)
      ) {
        return {
          notesByRequestId,
          error:
            'Admin gift notes RPC (get_admin_gift_request_notes) is unavailable in Supabase. Run migration 005_gift_center.sql to enable internal gift request notes.',
        };
      }

      if (code === '42501' || /permission denied|forbidden|admin/i.test(msg)) {
        return {
          notesByRequestId,
          error: formatSupabaseError(
            error,
            'Access denied when loading internal gift notes via get_admin_gift_request_notes.'
          ),
        };
      }

      return {
        notesByRequestId,
        error: formatSupabaseError(
          error,
          'Unable to load internal gift notes via get_admin_gift_request_notes.'
        ),
      };
    }

    if (!Array.isArray(data)) {
      return {
        notesByRequestId,
        error:
          'Admin gift notes RPC (get_admin_gift_request_notes) returned an unexpected response.',
      };
    }

    for (const row of data) {
      if (row && typeof row.request_id === 'string' && row.request_id.trim()) {
        notesByRequestId.set(
          row.request_id,
          typeof row.admin_note === 'string' ? row.admin_note : null
        );
      }
    }

    return { notesByRequestId, error: null };
  } catch (err) {
    return {
      notesByRequestId,
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling get_admin_gift_request_notes RPC.',
    };
  }
}

export async function getAdminGiftCenterData(): Promise<{
  data: AdminGiftCenterData;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: { offers: [], requests: [], adminNotesError: null },
      error: null,
    };
  }

  try {
    const [offersRes, requestsRes] = await Promise.all([
      supabase
        .from('gift_offers')
        .select(
          'id, name_ar, name_en, description_ar, description_en, benefit_ar, benefit_en, image_url, form_fields, processing_time_hours, max_requests, is_active, sort_order, created_at, updated_at'
        )
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      // Omit admin_note from direct SELECT; load internal notes via get_admin_gift_request_notes RPC.
      supabase
        .from('gift_requests')
        .select(
          'id, gift_offer_id, user_id, account_email, gift_name_ar_snapshot, gift_name_en_snapshot, request_data, status, created_at, updated_at, processed_at, invitation_sent_at, activated_at'
        )
        .order('created_at', { ascending: false }),
    ]);

    const firstError = offersRes.error || requestsRes.error;
    if (firstError) {
      return {
        data: { offers: [], requests: [], adminNotesError: null },
        error: formatSupabaseError(
          firstError,
          'Failed to load Gift Center data from Supabase. Ensure 005_gift_center.sql has been executed.'
        ),
      };
    }

    const offerRows = (offersRes.data ?? []).map((row) =>
      normalizeGiftOfferRow(row as unknown as Record<string, unknown>)
    );

    const requestRows = requestsRes.data ?? [];
    const userIds = Array.from(
      new Set(requestRows.map((r) => r.user_id).filter(Boolean))
    );

    const [profilesRes, notesRes] = await Promise.all([
      userIds.length > 0
        ? supabase
            .from('customer_profiles')
            .select('user_id, full_name, phone, created_at, updated_at')
            .in('user_id', userIds)
        : Promise.resolve({ data: [], error: null }),
      getAdminGiftRequestNotes(),
    ]);

    const profilesByUserId = new Map<string, CustomerProfile>();
    for (const prof of (profilesRes.data ?? []) as CustomerProfile[]) {
      profilesByUserId.set(prof.user_id, prof);
    }

    const normalizedRequests: AdminGiftRequest[] = requestRows.map((row) => {
      const base = normalizeCustomerGiftRequestRow(
        row as unknown as Record<string, unknown>
      );
      return {
        ...base,
        admin_note: notesRes.notesByRequestId.get(base.id) ?? null,
        customer_profile: profilesByUserId.get(base.user_id) ?? null,
      };
    });

    return {
      data: {
        offers: offerRows,
        requests: normalizedRequests,
        adminNotesError: notesRes.error,
      },
      error: null,
    };
  } catch (err) {
    return {
      data: { offers: [], requests: [], adminNotesError: null },
      error: err instanceof Error ? err.message : 'Network error loading Gift Center data.',
    };
  }
}

function validateGiftOfferInput(
  input: GiftOfferMutationInput
): { error: string | null; payload?: Record<string, unknown> } {
  const nameAr = input.name_ar.trim();
  const nameEn = input.name_en.trim();

  if (!nameAr || !nameEn) {
    return { error: 'Both Arabic and English gift names are required.' };
  }

  const imageUrl = input.image_url?.trim() || null;
  if (!isSafeGiftImageUrl(imageUrl)) {
    return { error: 'Image URL must be a valid HTTP(S) URL or storage path.' };
  }

  const processingHours = Math.floor(Number(input.processing_time_hours));
  if (!Number.isInteger(processingHours) || processingHours < 1) {
    return { error: 'Processing time must be a whole number of at least 1 hour.' };
  }

  let maxRequests: number | null = null;
  if (input.max_requests !== null && input.max_requests !== undefined) {
    const parsedMax = Math.floor(Number(input.max_requests));
    if (!Number.isInteger(parsedMax) || parsedMax < 1) {
      return { error: 'Maximum requests must be blank (unlimited) or at least 1.' };
    }
    maxRequests = parsedMax;
  }

  const fieldsCheck = validateGiftFormFieldsDefinition(input.form_fields);
  if (!fieldsCheck.valid) {
    return { error: fieldsCheck.error || 'Invalid dynamic form fields configuration.' };
  }

  return {
    error: null,
    payload: {
      name_ar: nameAr,
      name_en: nameEn,
      description_ar: input.description_ar.trim(),
      description_en: input.description_en.trim(),
      benefit_ar: input.benefit_ar.trim(),
      benefit_en: input.benefit_en.trim(),
      image_url: imageUrl,
      form_fields: fieldsCheck.sanitized as unknown as Json,
      processing_time_hours: processingHours,
      max_requests: maxRequests,
      is_active: Boolean(input.is_active),
      sort_order: Math.floor(Number(input.sort_order) || 0),
    },
  };
}

export async function createAdminGiftOffer(
  input: GiftOfferMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to create gift offers.' };
  }

  const check = validateGiftOfferInput(input);
  if (check.error || !check.payload) {
    return { error: check.error || 'Invalid gift offer payload.' };
  }

  const { error } = await supabase
    .from('gift_offers')
    .insert(check.payload as never);

  return {
    error: error ? formatSupabaseError(error, 'Failed to create gift offer.') : null,
  };
}

export async function updateAdminGiftOffer(
  offerId: string,
  input: GiftOfferMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to update gift offers.' };
  }

  const check = validateGiftOfferInput(input);
  if (check.error || !check.payload) {
    return { error: check.error || 'Invalid gift offer payload.' };
  }

  const { error } = await supabase
    .from('gift_offers')
    .update(check.payload as never)
    .eq('id', offerId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update gift offer.') : null,
  };
}

export async function toggleGiftOfferActiveStatus(
  offerId: string,
  nextActive: boolean
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to update gift visibility.' };
  }

  const { error } = await supabase
    .from('gift_offers')
    .update({ is_active: nextActive })
    .eq('id', offerId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update gift offer status.') : null,
  };
}

export async function updateGiftOfferSortOrder(
  offerId: string,
  sortOrder: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to reorder gift offers.' };
  }

  const { error } = await supabase
    .from('gift_offers')
    .update({ sort_order: Math.floor(sortOrder) })
    .eq('id', offerId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update gift display order.') : null,
  };
}

export async function deleteAdminGiftOffer(
  offerId: string,
  imageUrl?: string | null
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to delete gift offers.' };
  }

  const { error } = await supabase.from('gift_offers').delete().eq('id', offerId);
  if (error) {
    return {
      error: formatSupabaseError(
        error,
        'Failed to delete gift offer. Offers with existing customer requests cannot be deleted; deactivate them instead.'
      ),
    };
  }

  if (imageUrl) {
    await deleteProductImage(imageUrl);
  }

  return { error: null };
}

/**
 * Updates a gift request's status (and optionally admin_note).
 * Database trigger automatically maintains updated_at, processed_at,
 * invitation_sent_at, and activated_at timestamps.
 */
export async function updateAdminGiftRequest(
  requestId: string,
  input: AdminGiftRequestUpdateInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to update gift requests.' };
  }

  if (!isValidGiftRequestStatus(input.status)) {
    return { error: 'Invalid gift request status value.' };
  }

  const updatePayload: { status: GiftRequestStatus; admin_note?: string | null } = {
    status: input.status,
  };

  if (input.admin_note !== undefined) {
    updatePayload.admin_note = input.admin_note?.trim() || null;
  }

  const { error } = await supabase
    .from('gift_requests')
    .update(updatePayload)
    .eq('id', requestId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update gift request.') : null,
  };
}
