import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from '../data/previewCatalog';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
  supabaseEnv,
} from '../lib/supabase';
import {
  isValidOrderStatus,
  type AdminOrderRecord,
  type AdminOrderUpdateInput,
  type Category,
  type CategoryUpdateInput,
  type CustomerProfile,
  type DataSource,
  type OrderItem,
  type OrderStatus,
  type Product,
  type ProductMutationInput,
  type ServiceResult,
} from '../types/database';
import { deleteProductImage, resolveProductImageUrl } from './storageService';

export interface AdminWorkspaceData {
  products: Product[];
  categories: Category[];
  orders: AdminOrderRecord[];
  adminNotesError: string | null;
  customerDetailsError: string | null;
  source: DataSource;
}

export interface AdminOrderCustomerDetails {
  order_id: string;
  customer_user_id: string;
  customer_email: string | null;
  customer_full_name: string | null;
  customer_phone: string | null;
}

function normalizeAdminOrderStatus(raw: unknown): OrderStatus {
  const value = String(raw ?? 'pending_confirmation');
  return isValidOrderStatus(value) ? value : 'pending_confirmation';
}

/**
 * Verifies whether the authenticated user's UUID exists in `public.admin_users`.
 * Database RLS remains the security authority for all mutations.
 */
export async function verifyAdminMembership(userId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase || !userId) return false;

  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) return false;
    return data.user_id === userId;
  } catch {
    return false;
  }
}

/**
 * Retrieves internal admin order notes exclusively through the admin-only
 * `get_admin_order_notes` Supabase RPC (which enforces server-side admin verification).
 */
export async function getAdminOrderNotes(): Promise<{
  notesByOrderId: Map<string, string | null>;
  error: string | null;
}> {
  const notesByOrderId = new Map<string, string | null>();

  if (!isSupabaseConfigured || !supabase) {
    return {
      notesByOrderId,
      error: 'Supabase is not configured.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('get_admin_order_notes');

    if (error) {
      const code = error.code ?? '';
      const msg = error.message ?? '';
      if (
        code === 'PGRST202' ||
        code === '42883' ||
        /could not find the function|does not exist/i.test(msg)
      ) {
        return {
          notesByOrderId,
          error:
            'Internal admin notes RPC (get_admin_order_notes) is unavailable in Supabase. Install the admin-only database function to load internal order notes.',
        };
      }

      if (code === '42501' || /permission denied|forbidden|admin/i.test(msg)) {
        return {
          notesByOrderId,
          error: formatSupabaseError(
            error,
            'Access denied when loading internal admin notes via get_admin_order_notes.'
          ),
        };
      }

      return {
        notesByOrderId,
        error: formatSupabaseError(
          error,
          'Unable to load internal admin notes via get_admin_order_notes.'
        ),
      };
    }

    if (!Array.isArray(data)) {
      return {
        notesByOrderId,
        error:
          'Internal admin notes RPC (get_admin_order_notes) returned an unexpected response format.',
      };
    }

    for (const row of data) {
      if (row && typeof row.order_id === 'string' && row.order_id.trim()) {
        notesByOrderId.set(
          row.order_id,
          typeof row.admin_note === 'string' ? row.admin_note : null
        );
      }
    }

    return { notesByOrderId, error: null };
  } catch (err) {
    return {
      notesByOrderId,
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling get_admin_order_notes RPC.',
    };
  }
}

/**
 * Retrieves customer account email, full_name, and phone per order exclusively
 * through the admin-only `get_admin_order_customer_details` Supabase RPC.
 */
export async function getAdminOrderCustomerDetails(): Promise<{
  detailsByOrderId: Map<string, AdminOrderCustomerDetails>;
  error: string | null;
}> {
  const detailsByOrderId = new Map<string, AdminOrderCustomerDetails>();

  if (!isSupabaseConfigured || !supabase) {
    return {
      detailsByOrderId,
      error: 'Supabase is not configured.',
    };
  }

  try {
    const { data, error } = await supabase.rpc('get_admin_order_customer_details');

    if (error) {
      const code = error.code ?? '';
      const msg = error.message ?? '';
      if (
        code === 'PGRST202' ||
        code === '42883' ||
        /could not find the function|does not exist/i.test(msg)
      ) {
        return {
          detailsByOrderId,
          error:
            'Admin order customer details RPC (get_admin_order_customer_details) is unavailable in Supabase.',
        };
      }

      if (code === '42501' || /permission denied|forbidden|admin/i.test(msg)) {
        return {
          detailsByOrderId,
          error: formatSupabaseError(
            error,
            'Access denied when loading order customer details via get_admin_order_customer_details.'
          ),
        };
      }

      return {
        detailsByOrderId,
        error: formatSupabaseError(
          error,
          'Unable to load order customer details via get_admin_order_customer_details.'
        ),
      };
    }

    if (!Array.isArray(data)) {
      return {
        detailsByOrderId,
        error:
          'Admin order customer details RPC (get_admin_order_customer_details) returned an unexpected response format.',
      };
    }

    for (const row of data) {
      if (row && typeof row.order_id === 'string' && row.order_id.trim()) {
        detailsByOrderId.set(row.order_id, {
          order_id: row.order_id,
          customer_user_id:
            typeof row.customer_user_id === 'string' ? row.customer_user_id : '',
          customer_email:
            typeof row.customer_email === 'string' && row.customer_email.trim()
              ? row.customer_email.trim()
              : null,
          customer_full_name:
            typeof row.customer_full_name === 'string' &&
            row.customer_full_name.trim()
              ? row.customer_full_name.trim()
              : null,
          customer_phone:
            typeof row.customer_phone === 'string' && row.customer_phone.trim()
              ? row.customer_phone.trim()
              : null,
        });
      }
    }

    return { detailsByOrderId, error: null };
  } catch (err) {
    return {
      detailsByOrderId,
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling get_admin_order_customer_details RPC.',
    };
  }
}

export async function getAdminWorkspaceData(): Promise<ServiceResult<AdminWorkspaceData>> {
  if (!isSupabaseConfigured || !supabase) {
    if (supabaseEnv.isProduction) {
      return {
        data: {
          products: [],
          categories: [],
          orders: [],
          adminNotesError: null,
          customerDetailsError: null,
          source: 'supabase',
        },
        source: 'supabase',
        error:
          'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are required.',
      };
    }

    return {
      data: {
        products: PREVIEW_PRODUCTS,
        categories: PREVIEW_CATEGORIES,
        orders: [],
        adminNotesError: null,
        customerDetailsError: null,
        source: 'preview',
      },
      source: 'preview',
      error: null,
    };
  }

  try {
    const [productsRes, categoriesRes, ordersRes] = await Promise.all([
      supabase
        .from('products')
        .select(
          `
          id, category_id, name_ar, name_en, description_ar, description_en,
          price, currency, stock_quantity, image_path, is_active, sort_order,
          created_at, updated_at,
          categories ( id, slug, name_en, name_ar )
        `
        )
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase
        .from('categories')
        .select('id, name_ar, name_en, slug, is_active, sort_order, created_at, updated_at')
        .order('sort_order', { ascending: true }),
      // Omit admin_note from direct public.orders SELECT; load internal notes via get_admin_order_notes RPC.
      supabase
        .from('orders')
        .select(
          'id, order_number, customer_user_id, status, currency, subtotal, total_amount, customer_note, created_at, updated_at'
        )
        .order('created_at', { ascending: false }),
    ]);

    const firstError = productsRes.error || categoriesRes.error || ordersRes.error;
    if (firstError) {
      return {
        data: {
          products: [],
          categories: [],
          orders: [],
          adminNotesError: null,
          customerDetailsError: null,
          source: 'supabase',
        },
        source: 'supabase',
        error: formatSupabaseError(firstError, 'Failed to load admin data from Supabase.'),
      };
    }

    const orderRows = ordersRes.data ?? [];
    const orderIds = orderRows.map((o) => o.id);
    const customerIds = Array.from(
      new Set(orderRows.map((o) => o.customer_user_id).filter(Boolean))
    );

    const [itemsRes, profilesRes, adminNotesRes, customerDetailsRes] =
      await Promise.all([
        orderIds.length > 0
          ? supabase
              .from('order_items')
              .select(
                'id, order_id, product_id, product_name_ar_snapshot, product_name_en_snapshot, image_path_snapshot, unit_price, currency, quantity, line_total, created_at'
              )
              .in('order_id', orderIds)
              .order('created_at', { ascending: true })
          : Promise.resolve({ data: [], error: null }),
        customerIds.length > 0
          ? supabase
              .from('customer_profiles')
              .select('user_id, full_name, phone, created_at, updated_at')
              .in('user_id', customerIds)
          : Promise.resolve({ data: [], error: null }),
        getAdminOrderNotes(),
        getAdminOrderCustomerDetails(),
      ]);

    const itemsByOrder = new Map<string, OrderItem[]>();
    for (const row of itemsRes.data ?? []) {
      const rec = row as unknown as Record<string, unknown>;
      const imagePath =
        typeof rec.image_path_snapshot === 'string' && rec.image_path_snapshot.trim()
          ? rec.image_path_snapshot.trim()
          : null;
      const item: OrderItem = {
        id: String(rec.id),
        order_id: String(rec.order_id),
        product_id: rec.product_id ? String(rec.product_id) : null,
        product_name_ar_snapshot: String(rec.product_name_ar_snapshot ?? ''),
        product_name_en_snapshot: String(rec.product_name_en_snapshot ?? ''),
        image_path_snapshot: imagePath,
        image_url: resolveProductImageUrl(imagePath),
        unit_price: Number(rec.unit_price ?? 0),
        currency:
          typeof rec.currency === 'string' && rec.currency.trim()
            ? rec.currency.trim()
            : 'USD',
        quantity: Math.max(1, Math.floor(Number(rec.quantity ?? 1))),
        line_total: Number(rec.line_total ?? 0),
        created_at: String(rec.created_at ?? new Date().toISOString()),
      };
      const existing = itemsByOrder.get(item.order_id) ?? [];
      existing.push(item);
      itemsByOrder.set(item.order_id, existing);
    }

    const profilesByUserId = new Map<string, CustomerProfile>();
    for (const prof of (profilesRes.data ?? []) as CustomerProfile[]) {
      profilesByUserId.set(prof.user_id, prof);
    }

    const normalizedOrders: AdminOrderRecord[] = orderRows.map((ord) => {
      const profile = profilesByUserId.get(ord.customer_user_id) ?? null;
      const details = customerDetailsRes.detailsByOrderId.get(ord.id);

      const resolvedFullName =
        profile?.full_name?.trim() ||
        details?.customer_full_name?.trim() ||
        null;
      const resolvedPhone =
        profile?.phone?.trim() ||
        details?.customer_phone?.trim() ||
        null;
      const resolvedEmail = details?.customer_email?.trim() || null;

      return {
        id: ord.id,
        order_number: ord.order_number,
        customer_user_id: ord.customer_user_id,
        status: normalizeAdminOrderStatus(ord.status),
        currency: typeof ord.currency === 'string' ? ord.currency.trim() : '',
        subtotal: Number(ord.subtotal ?? 0),
        total_amount: Number(ord.total_amount ?? 0),
        customer_note: ord.customer_note ?? null,
        admin_note: adminNotesRes.notesByOrderId.get(ord.id) ?? null,
        customer_email: resolvedEmail,
        customer_full_name: resolvedFullName,
        customer_phone: resolvedPhone,
        created_at: ord.created_at,
        updated_at: ord.updated_at,
        items: itemsByOrder.get(ord.id) ?? [],
        customer_profile: profile,
      };
    });

    const normalizedProducts: Product[] = (productsRes.data ?? []).map((row) => {
      const rec = row as unknown as Record<string, unknown>;
      const catObj = Array.isArray(rec.categories)
        ? (rec.categories[0] as Record<string, unknown> | undefined)
        : (rec.categories as Record<string, unknown> | undefined);
      const categorySlug =
        typeof catObj?.slug === 'string' ? catObj.slug : undefined;
      const imagePath =
        typeof rec.image_path === 'string' && rec.image_path.trim().length > 0
          ? rec.image_path.trim()
          : null;

      return {
        id: String(rec.id),
        category_id: String(rec.category_id ?? ''),
        name_ar: String(rec.name_ar ?? ''),
        name_en: String(rec.name_en ?? ''),
        description_ar: String(rec.description_ar ?? ''),
        description_en: String(rec.description_en ?? ''),
        price: Number(rec.price ?? 0),
        currency:
          typeof rec.currency === 'string' && rec.currency.trim()
            ? rec.currency.trim()
            : 'USD',
        stock_quantity: Math.max(0, Math.floor(Number(rec.stock_quantity ?? 0))),
        image_path: imagePath,
        image_url: resolveProductImageUrl(imagePath, categorySlug),
        is_active: Boolean(rec.is_active),
        sort_order: Number(rec.sort_order ?? 0),
        created_at: String(rec.created_at ?? new Date().toISOString()),
        updated_at: String(rec.updated_at ?? rec.created_at ?? new Date().toISOString()),
        category: catObj
          ? {
              id: String(catObj.id),
              slug: String(catObj.slug),
              name_en: String(catObj.name_en),
              name_ar: String(catObj.name_ar),
            }
          : undefined,
      };
    });

    return {
      data: {
        products: normalizedProducts,
        categories: (categoriesRes.data ?? []) as Category[],
        orders: normalizedOrders,
        adminNotesError: adminNotesRes.error,
        customerDetailsError: customerDetailsRes.error,
        source: 'supabase',
      },
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: {
        products: [],
        categories: [],
        orders: [],
        adminNotesError: null,
        customerDetailsError: null,
        source: 'supabase',
      },
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading admin data.',
    };
  }
}

/* ============================================================================
 * Products CRUD (Exact columns enforced; RLS validates admin_users)
 * ========================================================================== */

export async function createAdminProduct(
  input: ProductMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      error:
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to save changes.',
    };
  }

  if (input.stock_quantity < 0 || !Number.isInteger(input.stock_quantity)) {
    return { error: 'Stock quantity must be a whole number of 0 or greater.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { error: 'Price must be a valid non-negative number.' };
  }

  const { error } = await supabase.from('products').insert({
    category_id: input.category_id,
    name_ar: input.name_ar.trim(),
    name_en: input.name_en.trim(),
    description_ar: input.description_ar.trim(),
    description_en: input.description_en.trim(),
    price: input.price,
    currency: input.currency.trim().toUpperCase() || 'USD',
    stock_quantity: input.stock_quantity,
    image_path: input.image_path?.trim() || null,
    is_active: input.is_active,
    sort_order: Math.floor(input.sort_order),
  });

  return { error: error ? formatSupabaseError(error, 'Failed to create product.') : null };
}

export async function updateAdminProduct(
  productId: string,
  input: ProductMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for product updates.' };
  }

  if (input.stock_quantity < 0 || !Number.isInteger(input.stock_quantity)) {
    return { error: 'Stock quantity must be a whole number of 0 or greater.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { error: 'Price must be a valid non-negative number.' };
  }

  const { error } = await supabase
    .from('products')
    .update({
      category_id: input.category_id,
      name_ar: input.name_ar.trim(),
      name_en: input.name_en.trim(),
      description_ar: input.description_ar.trim(),
      description_en: input.description_en.trim(),
      price: input.price,
      currency: input.currency.trim().toUpperCase() || 'USD',
      stock_quantity: input.stock_quantity,
      image_path: input.image_path?.trim() || null,
      is_active: input.is_active,
      sort_order: Math.floor(input.sort_order),
    })
    .eq('id', productId);

  return { error: error ? formatSupabaseError(error, 'Failed to update product.') : null };
}

export async function updateProductStockQuantity(
  productId: string,
  stockQuantity: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to update stock.' };
  }

  if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
    return { error: 'Stock quantity cannot be negative.' };
  }

  const { error } = await supabase
    .from('products')
    .update({ stock_quantity: stockQuantity })
    .eq('id', productId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update stock quantity.') : null,
  };
}

export async function updateProductSortOrder(
  productId: string,
  sortOrder: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to reorder products.' };
  }

  const { error } = await supabase
    .from('products')
    .update({ sort_order: Math.floor(sortOrder) })
    .eq('id', productId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update product order.') : null,
  };
}

export async function toggleProductActiveStatus(
  productId: string,
  nextActive: boolean
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for mutations.' };
  }

  const { error } = await supabase
    .from('products')
    .update({ is_active: nextActive })
    .eq('id', productId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to toggle product status.') : null,
  };
}

export async function deleteAdminProduct(
  productId: string,
  imagePath?: string | null
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for mutations.' };
  }

  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) {
    return { error: formatSupabaseError(error, 'Failed to delete product.') };
  }

  if (imagePath) {
    await deleteProductImage(imagePath);
  }

  return { error: null };
}

/* ============================================================================
 * Categories Management (Exact columns enforced; RLS validates admin_users)
 * ========================================================================== */

export async function updateAdminCategory(
  categoryId: string,
  input: CategoryUpdateInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category updates.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({
      name_ar: input.name_ar.trim(),
      name_en: input.name_en.trim(),
      slug: input.slug.trim(),
      is_active: input.is_active,
      sort_order: Math.floor(input.sort_order),
    })
    .eq('id', categoryId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update category.') : null,
  };
}

export async function toggleCategoryActiveStatus(
  categoryId: string,
  nextActive: boolean
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category updates.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({ is_active: nextActive })
    .eq('id', categoryId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update category visibility.') : null,
  };
}

export async function updateCategorySortOrder(
  categoryId: string,
  sortOrder: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category updates.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({ sort_order: Math.floor(sortOrder) })
    .eq('id', categoryId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update category order.') : null,
  };
}

export async function deleteAdminCategory(
  categoryId: string
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category deletion.' };
  }

  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  return {
    error: error ? formatSupabaseError(error, 'Failed to delete category.') : null,
  };
}

/* ============================================================================
 * Admin Order Management (Verified admin_users only; RLS enforced)
 * ========================================================================== */

/**
 * Builds the `public.orders` update payload safely.
 * Never converts an empty string `admin_note` to `null` (column is NOT NULL).
 * When `admin_note` is omitted (`undefined`), the existing value is preserved untouched.
 */
export function buildAdminOrderUpdatePayload(
  input: AdminOrderUpdateInput
): { status: OrderStatus; admin_note?: string } {
  const updatePayload: { status: OrderStatus; admin_note?: string } = {
    status: input.status,
  };

  if (input.admin_note !== undefined) {
    updatePayload.admin_note =
      typeof input.admin_note === 'string' ? input.admin_note.trim() : '';
  }

  return updatePayload;
}

export async function updateAdminOrder(
  orderId: string,
  input: AdminOrderUpdateInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to update orders.' };
  }

  if (!isValidOrderStatus(input.status)) {
    return { error: 'Invalid order status value.' };
  }

  const updatePayload = buildAdminOrderUpdatePayload(input);

  const { error } = await supabase
    .from('orders')
    .update(updatePayload)
    .eq('id', orderId);

  return {
    error: error ? formatSupabaseError(error, 'Failed to update order.') : null,
  };
}
