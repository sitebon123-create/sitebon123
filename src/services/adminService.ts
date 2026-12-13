import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from '../data/previewCatalog';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
  supabaseEnv,
} from '../lib/supabase';
import type {
  Category,
  CategoryUpdateInput,
  DataSource,
  Product,
  ProductMutationInput,
  ServiceResult,
} from '../types/database';
import { deleteProductImage, resolveProductImageUrl } from './storageService';

export interface AdminWorkspaceData {
  products: Product[];
  categories: Category[];
  source: DataSource;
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

export async function getAdminWorkspaceData(): Promise<ServiceResult<AdminWorkspaceData>> {
  if (!isSupabaseConfigured || !supabase) {
    if (supabaseEnv.isProduction) {
      return {
        data: { products: [], categories: [], source: 'supabase' },
        source: 'supabase',
        error:
          'Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are required.',
      };
    }

    return {
      data: {
        products: PREVIEW_PRODUCTS,
        categories: PREVIEW_CATEGORIES,
        source: 'preview',
      },
      source: 'preview',
      error: null,
    };
  }

  try {
    const [productsRes, categoriesRes] = await Promise.all([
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
    ]);

    const firstError = productsRes.error || categoriesRes.error;
    if (firstError) {
      return {
        data: { products: [], categories: [], source: 'supabase' },
        source: 'supabase',
        error: formatSupabaseError(firstError, 'Failed to load admin data from Supabase.'),
      };
    }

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
        source: 'supabase',
      },
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: { products: [], categories: [], source: 'supabase' },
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
