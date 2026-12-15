import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import {
  isValidOrderStatus,
  type CreateOrderRpcItem,
  type CreateOrderRpcResult,
  type CustomerOrderRecord,
  type CustomerProfile,
  type OrderItem,
  type OrderStatus,
} from '../types/database';
import { resolveProductImageUrl } from './storageService';

/**
 * Validates that a post-auth redirect target stays strictly on the same origin
 * (prevents open redirects via protocol-relative `//` or external URLs).
 */
export function sanitizeInternalRedirect(
  target: string | null | undefined,
  fallback = '/account'
): string {
  if (!target) return fallback;
  const trimmed = target.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\')
  ) {
    return fallback;
  }
  return trimmed;
}

function normalizeOrderItem(row: Record<string, unknown>): OrderItem {
  const imagePath =
    typeof row.image_path_snapshot === 'string' && row.image_path_snapshot.trim()
      ? row.image_path_snapshot.trim()
      : null;

  return {
    id: String(row.id),
    order_id: String(row.order_id),
    product_id: row.product_id ? String(row.product_id) : null,
    product_name_ar_snapshot: String(row.product_name_ar_snapshot ?? ''),
    product_name_en_snapshot: String(row.product_name_en_snapshot ?? ''),
    image_path_snapshot: imagePath,
    image_url: resolveProductImageUrl(imagePath),
    unit_price: Number(row.unit_price ?? 0),
    currency:
      typeof row.currency === 'string' && row.currency.trim()
        ? row.currency.trim()
        : 'USD',
    quantity: Math.max(1, Math.floor(Number(row.quantity ?? 1))),
    line_total: Number(row.line_total ?? 0),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

function normalizeStatus(raw: unknown): OrderStatus {
  const str = String(raw ?? 'pending_confirmation');
  return isValidOrderStatus(str) ? str : 'pending_confirmation';
}

/* ============================================================================
 * Customer Profile (`public.customer_profiles` — RLS scoped to auth.uid())
 * ========================================================================== */

export async function getMyCustomerProfile(): Promise<{
  data: CustomerProfile | null;
  error: string | null;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: 'Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    };
  }

  try {
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return {
        data: null,
        error: 'Your session has expired. Please sign in again.',
      };
    }

    const { data, error } = await supabase
      .from('customer_profiles')
      .select('user_id, full_name, phone, created_at, updated_at')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      return {
        data: null,
        error: formatSupabaseError(error, 'Unable to load your profile.'),
      };
    }

    return { data: data as CustomerProfile | null, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error loading profile.',
    };
  }
}

export async function updateMyCustomerProfile(input: {
  full_name: string;
  phone: string;
}): Promise<{ data: CustomerProfile | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: 'Supabase is not configured.',
    };
  }

  const trimmedName = input.full_name.trim();
  const trimmedPhone = input.phone.trim();

  if (!trimmedName) {
    return { data: null, error: 'Full name is required.' };
  }

  try {
    const {
      data: { user },
      error: userErr,
    } = await supabase.auth.getUser();

    if (userErr || !user) {
      return {
        data: null,
        error: 'Your session has expired. Please sign in again.',
      };
    }

    // Never allow user_id to be mutated; strictly update only full_name and phone
    const { data, error } = await supabase
      .from('customer_profiles')
      .update({
        full_name: trimmedName,
        phone: trimmedPhone || null,
      })
      .eq('user_id', user.id)
      .select('user_id, full_name, phone, created_at, updated_at')
      .maybeSingle();

    if (error) {
      return {
        data: null,
        error: formatSupabaseError(error, 'Failed to update profile.'),
      };
    }

    return { data: data as CustomerProfile | null, error: null };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error updating profile.',
    };
  }
}

/* ============================================================================
 * Secure Customer Order Creation (`create_customer_order` RPC ONLY)
 * ========================================================================== */

export async function createCustomerOrder(
  items: CreateOrderRpcItem[],
  customerNote?: string
): Promise<{ data: CreateOrderRpcResult | null; error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      data: null,
      error: 'Supabase is not configured. Live orders require a connected Supabase project.',
    };
  }

  const sanitizedItems = items
    .filter((item) => Boolean(item.product_id?.trim()))
    .map((item) => ({
      product_id: item.product_id.trim(),
      quantity: Math.floor(Number(item.quantity)),
    }));

  if (
    sanitizedItems.length === 0 ||
    sanitizedItems.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)
  ) {
    return {
      data: null,
      error: 'Please select a valid product and quantity of at least 1.',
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
        error: 'You must be signed in to place an order.',
      };
    }

    const noteText = customerNote?.trim() || null;

    // Pass ONLY product_id and quantity in p_items; server RPC computes authoritative prices & total.
    const { data, error } = await supabase.rpc('create_customer_order', {
      p_items: sanitizedItems,
      p_customer_note: noteText,
    });

    if (error) {
      return {
        data: null,
        error: formatSupabaseError(error, 'Unable to submit order.'),
      };
    }

    const rawRecord = (Array.isArray(data) ? data[0] : data) as
      | Record<string, unknown>
      | null
      | undefined;

    if (!rawRecord || typeof rawRecord !== 'object') {
      return {
        data: null,
        error: 'Order was submitted, but the server returned an unexpected response.',
      };
    }

    const orderId = String(rawRecord.order_id ?? rawRecord.id ?? '').trim();

    if (!orderId) {
      return {
        data: null,
        error: 'Order was submitted, but no order ID was returned to verify confirmation details.',
      };
    }

    // Fetch authoritative saved confirmation fields from public.orders (never selecting admin_note).
    const { data: savedOrder, error: savedOrderErr } = await supabase
      .from('orders')
      .select('id, order_number, status, currency, total_amount')
      .eq('id', orderId)
      .eq('customer_user_id', session.user.id)
      .maybeSingle();

    if (savedOrderErr) {
      return {
        data: null,
        error: formatSupabaseError(
          savedOrderErr,
          'Your order was submitted, but the saved confirmation details could not be loaded. Please check My Orders.'
        ),
      };
    }

    if (!savedOrder) {
      return {
        data: null,
        error:
          'Your order was submitted, but the saved order record could not be retrieved. Please check My Orders.',
      };
    }

    const savedOrderNumber =
      typeof savedOrder.order_number === 'string' ? savedOrder.order_number.trim() : '';
    const savedCurrency =
      typeof savedOrder.currency === 'string' ? savedOrder.currency.trim() : '';
    const savedTotalAmount = Number(savedOrder.total_amount);
    const savedStatus =
      typeof savedOrder.status === 'string' ? savedOrder.status.trim() : '';

    if (
      !savedOrderNumber ||
      !savedCurrency ||
      !Number.isFinite(savedTotalAmount) ||
      !isValidOrderStatus(savedStatus)
    ) {
      return {
        data: null,
        error:
          'The saved order record returned incomplete confirmation details. Please inspect your order in My Orders.',
      };
    }

    return {
      data: {
        orderId: savedOrder.id,
        orderNumber: savedOrderNumber,
        totalAmount: savedTotalAmount,
        currency: savedCurrency,
        status: savedStatus,
      },
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error: err instanceof Error ? err.message : 'Network error submitting order.',
    };
  }
}

/* ============================================================================
 * Customer Order History (RLS-protected read of own orders & order_items)
 * ========================================================================== */

export async function getMyCustomerOrders(): Promise<{
  data: CustomerOrderRecord[];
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

    // Explicitly scope by authenticated user.id and exclude internal admin_note column
    const { data: orderRows, error: ordersErr } = await supabase
      .from('orders')
      .select(
        'id, order_number, customer_user_id, status, currency, subtotal, total_amount, customer_note, created_at, updated_at'
      )
      .eq('customer_user_id', user.id)
      .order('created_at', { ascending: false });

    if (ordersErr) {
      return {
        data: [],
        error: formatSupabaseError(ordersErr, 'Failed to load your orders.'),
      };
    }

    const orders = orderRows ?? [];
    if (orders.length === 0) {
      return { data: [], error: null };
    }

    const orderIds = orders.map((o) => o.id);
    const { data: itemRows, error: itemsErr } = await supabase
      .from('order_items')
      .select(
        'id, order_id, product_id, product_name_ar_snapshot, product_name_en_snapshot, image_path_snapshot, unit_price, currency, quantity, line_total, created_at'
      )
      .in('order_id', orderIds)
      .order('created_at', { ascending: true });

    if (itemsErr) {
      return {
        data: [],
        error: formatSupabaseError(itemsErr, 'Failed to load order items.'),
      };
    }

    const itemsByOrder = new Map<string, OrderItem[]>();
    for (const row of itemRows ?? []) {
      const normalized = normalizeOrderItem(row as unknown as Record<string, unknown>);
      const list = itemsByOrder.get(normalized.order_id) ?? [];
      list.push(normalized);
      itemsByOrder.set(normalized.order_id, list);
    }

    const normalizedOrders: CustomerOrderRecord[] = orders.map((ord) => ({
      id: ord.id,
      order_number: ord.order_number,
      customer_user_id: ord.customer_user_id,
      status: normalizeStatus(ord.status),
      currency: typeof ord.currency === 'string' ? ord.currency.trim() : '',
      subtotal: Number(ord.subtotal ?? 0),
      total_amount: Number(ord.total_amount ?? 0),
      customer_note: ord.customer_note ?? null,
      created_at: ord.created_at,
      updated_at: ord.updated_at,
      items: itemsByOrder.get(ord.id) ?? [],
    }));

    return { data: normalizedOrders, error: null };
  } catch (err) {
    return {
      data: [],
      error: err instanceof Error ? err.message : 'Network error loading orders.',
    };
  }
}
