import {
  PREVIEW_CATEGORIES,
  PREVIEW_PRODUCTS,
  PREVIEW_STORE_SETTINGS,
} from '../data/previewCatalog';
import { isSupabaseConfigured, supabase, supabaseEnv } from '../lib/supabase';
import type {
  Category,
  CategoryMutationInput,
  CustomerRecord,
  DataSource,
  OrderRecord,
  Product,
  ProductMutationInput,
  Profile,
  ServiceResult,
  StoreSettings,
} from '../types/database';
import type { Json } from '../types/supabase';
import { deleteProductImage } from './storageService';

export interface AdminOverviewData {
  products: Product[];
  categories: Category[];
  orders: OrderRecord[];
  customers: CustomerRecord[];
  settings: StoreSettings;
  source: DataSource;
}

export async function fetchVerifiedAdminProfile(userId: string): Promise<Profile | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, role, preferred_language, telegram_username, created_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as Profile;
}

export async function getAdminWorkspaceData(): Promise<ServiceResult<AdminOverviewData>> {
  if (!isSupabaseConfigured || !supabase) {
    if (supabaseEnv.isProduction) {
      return {
        data: {
          products: [],
          categories: [],
          orders: [],
          customers: [],
          settings: PREVIEW_STORE_SETTINGS,
          source: 'supabase',
        },
        source: 'supabase',
        error: 'Supabase environment variables are required for admin access in production.',
      };
    }

    return {
      data: {
        products: PREVIEW_PRODUCTS,
        categories: PREVIEW_CATEGORIES,
        orders: [],
        customers: [],
        settings: PREVIEW_STORE_SETTINGS,
        source: 'preview',
      },
      source: 'preview',
      error: null,
    };
  }

  try {
    const [productsRes, categoriesRes, ordersRes, customersRes, settingsRes] =
      await Promise.all([
        supabase
          .from('products')
          .select(
            `
            id, slug, sku, name_en, name_ar, description_en, description_ar,
            features_en, features_ar, price, compare_at_price, category_id,
            image_url, image_path, duration, duration_options, stock_status, is_featured,
            is_best_seller, is_active, popularity_score, delivery_type, created_at, updated_at,
            categories ( id, slug, name_en, name_ar )
          `
          )
          .order('created_at', { ascending: false }),
        supabase
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true }),
        supabase
          .from('orders')
          .select('*, order_items(*)')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase
          .from('customers')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(50),
        supabase.from('store_settings').select('*').eq('id', 'default').maybeSingle(),
      ]);

    const firstError =
      productsRes.error ||
      categoriesRes.error ||
      ordersRes.error ||
      customersRes.error ||
      settingsRes.error;

    if (firstError) {
      return {
        data: {
          products: [],
          categories: [],
          orders: [],
          customers: [],
          settings: PREVIEW_STORE_SETTINGS,
          source: 'supabase',
        },
        source: 'supabase',
        error: firstError.message,
      };
    }

    const normalizedProducts: Product[] = (productsRes.data ?? []).map((row) => {
      const rec = row as unknown as Record<string, unknown>;
      const catObj = Array.isArray(rec.categories)
        ? (rec.categories[0] as Record<string, unknown> | undefined)
        : (rec.categories as Record<string, unknown> | undefined);
      return {
        id: String(rec.id),
        slug: String(rec.slug ?? rec.id),
        sku: typeof rec.sku === 'string' ? rec.sku : null,
        name_en: String(rec.name_en ?? ''),
        name_ar: String(rec.name_ar ?? ''),
        description_en: String(rec.description_en ?? ''),
        description_ar: String(rec.description_ar ?? ''),
        features_en: Array.isArray(rec.features_en) ? (rec.features_en as string[]) : [],
        features_ar: Array.isArray(rec.features_ar) ? (rec.features_ar as string[]) : [],
        price: Number(rec.price ?? 0),
        compare_at_price: rec.compare_at_price != null ? Number(rec.compare_at_price) : null,
        category_id: String(rec.category_id ?? ''),
        category: catObj
          ? {
              id: String(catObj.id),
              slug: String(catObj.slug),
              name_en: String(catObj.name_en),
              name_ar: String(catObj.name_ar),
            }
          : undefined,
        image_url: String(rec.image_url ?? ''),
        image_path: typeof rec.image_path === 'string' ? rec.image_path : null,
        duration: String(rec.duration ?? '1 Month'),
        duration_options: Array.isArray(rec.duration_options)
          ? (rec.duration_options as Product['duration_options'])
          : [],
        stock_status: (rec.stock_status as Product['stock_status']) ?? 'in_stock',
        is_featured: Boolean(rec.is_featured),
        is_best_seller: Boolean(rec.is_best_seller),
        is_active: Boolean(rec.is_active),
        popularity_score: Number(rec.popularity_score ?? 0),
        delivery_type: (rec.delivery_type as Product['delivery_type']) ?? 'manual_telegram',
        created_at: String(rec.created_at ?? new Date().toISOString()),
        updated_at: typeof rec.updated_at === 'string' ? rec.updated_at : undefined,
      };
    });

    const mergedSettings: StoreSettings = settingsRes.data
      ? {
          ...PREVIEW_STORE_SETTINGS,
          ...(settingsRes.data as unknown as Partial<StoreSettings>),
        }
      : PREVIEW_STORE_SETTINGS;

    return {
      data: {
        products: normalizedProducts,
        categories: (categoriesRes.data ?? []) as Category[],
        orders: (ordersRes.data ?? []) as unknown as OrderRecord[],
        customers: (customersRes.data ?? []) as CustomerRecord[],
        settings: mergedSettings,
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
        customers: [],
        settings: PREVIEW_STORE_SETTINGS,
        source: 'supabase',
      },
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading admin workspace.',
    };
  }
}

/* ============================================================================
 * Products CRUD (Database RLS enforces authenticated admin role)
 * ========================================================================== */

export async function createAdminProduct(
  input: ProductMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      error:
        'Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to save live catalog changes.',
    };
  }

  const durationOptions: Json = (
    input.duration_options && input.duration_options.length > 0
      ? input.duration_options
      : [
          {
            label_en: input.duration.trim(),
            label_ar: input.duration.trim(),
            price: input.price,
            compare_at_price: input.compare_at_price,
          },
        ]
  ) as unknown as Json;

  const { error } = await supabase.from('products').insert({
    name_en: input.name_en.trim(),
    name_ar: input.name_ar.trim(),
    slug: input.slug.trim(),
    sku: input.sku?.trim() || null,
    description_en: input.description_en.trim(),
    description_ar: input.description_ar.trim(),
    features_en: input.features_en as unknown as Json,
    features_ar: input.features_ar as unknown as Json,
    price: input.price,
    compare_at_price: input.compare_at_price,
    category_id: input.category_id,
    image_url: input.image_url.trim(),
    image_path: input.image_path ?? null,
    duration: input.duration.trim(),
    duration_options: durationOptions,
    stock_status: input.stock_status,
    is_featured: input.is_featured,
    is_best_seller: input.is_best_seller,
    is_active: input.is_active,
  });

  return { error: error ? error.message : null };
}

export async function updateAdminProduct(
  productId: string,
  input: ProductMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for mutations.' };
  }

  const durationOptions: Json = (
    input.duration_options && input.duration_options.length > 0
      ? input.duration_options
      : [
          {
            label_en: input.duration.trim(),
            label_ar: input.duration.trim(),
            price: input.price,
            compare_at_price: input.compare_at_price,
          },
        ]
  ) as unknown as Json;

  const { error } = await supabase
    .from('products')
    .update({
      name_en: input.name_en.trim(),
      name_ar: input.name_ar.trim(),
      slug: input.slug.trim(),
      sku: input.sku?.trim() || null,
      description_en: input.description_en.trim(),
      description_ar: input.description_ar.trim(),
      features_en: input.features_en as unknown as Json,
      features_ar: input.features_ar as unknown as Json,
      price: input.price,
      compare_at_price: input.compare_at_price,
      category_id: input.category_id,
      image_url: input.image_url.trim(),
      image_path: input.image_path ?? null,
      duration: input.duration.trim(),
      duration_options: durationOptions,
      stock_status: input.stock_status,
      is_featured: input.is_featured,
      is_best_seller: input.is_best_seller,
      is_active: input.is_active,
    })
    .eq('id', productId);

  return { error: error ? error.message : null };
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

  return { error: error ? error.message : null };
}

export async function deleteAdminProduct(
  productId: string,
  imagePathOrUrl?: string | null
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for mutations.' };
  }

  const { error } = await supabase.from('products').delete().eq('id', productId);
  if (error) {
    return { error: error.message };
  }

  if (imagePathOrUrl) {
    await deleteProductImage(imagePathOrUrl);
  }

  return { error: null };
}

/* ============================================================================
 * Categories CRUD (Database RLS enforces authenticated admin role)
 * ========================================================================== */

export async function createAdminCategory(
  input: CategoryMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category mutations.' };
  }

  const { error } = await supabase.from('categories').insert({
    name_en: input.name_en.trim(),
    name_ar: input.name_ar.trim(),
    slug: input.slug.trim(),
    description_en: input.description_en.trim(),
    description_ar: input.description_ar.trim(),
    image_url: input.image_url.trim(),
    icon_name: input.icon_name.trim() || 'Layers',
    display_order: input.display_order,
    is_active: input.is_active,
  });

  return { error: error ? error.message : null };
}

export async function updateAdminCategory(
  categoryId: string,
  input: CategoryMutationInput
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category mutations.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({
      name_en: input.name_en.trim(),
      name_ar: input.name_ar.trim(),
      slug: input.slug.trim(),
      description_en: input.description_en.trim(),
      description_ar: input.description_ar.trim(),
      image_url: input.image_url.trim(),
      icon_name: input.icon_name.trim() || 'Layers',
      display_order: input.display_order,
      is_active: input.is_active,
    })
    .eq('id', categoryId);

  return { error: error ? error.message : null };
}

export async function toggleCategoryActiveStatus(
  categoryId: string,
  nextActive: boolean
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category mutations.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({ is_active: nextActive })
    .eq('id', categoryId);

  return { error: error ? error.message : null };
}

export async function updateCategoryDisplayOrder(
  categoryId: string,
  displayOrder: number
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category mutations.' };
  }

  const { error } = await supabase
    .from('categories')
    .update({ display_order: displayOrder })
    .eq('id', categoryId);

  return { error: error ? error.message : null };
}

export async function deleteAdminCategory(
  categoryId: string
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required for category mutations.' };
  }

  const { error } = await supabase.from('categories').delete().eq('id', categoryId);
  return { error: error ? error.message : null };
}

/* ============================================================================
 * Store Settings
 * ========================================================================== */

export async function updateAdminStoreSettings(
  patch: Partial<StoreSettings>
): Promise<{ error: string | null }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Live Supabase connection required to save store settings.' };
  }

  const { error } = await supabase
    .from('store_settings')
    .update(patch)
    .eq('id', 'default');

  return { error: error ? error.message : null };
}
