import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from '../data/previewCatalog';
import {
  formatSupabaseError,
  isSupabaseConfigured,
  supabase,
  supabaseEnv,
} from '../lib/supabase';
import type {
  Category,
  PaginatedServiceResult,
  Product,
  ProductQueryParams,
  ProductSortOption,
  ServiceResult,
} from '../types/database';
import { resolveProductImageUrl } from './storageService';

const DEFAULT_PAGE_SIZE = 9;

const CATEGORY_SELECT_COLUMNS =
  'id, name_ar, name_en, slug, is_active, sort_order, created_at, updated_at';

const PRODUCT_SELECT_COLUMNS = `
  id, category_id, name_ar, name_en, description_ar, description_en,
  price, currency, stock_quantity, image_path, is_active, sort_order,
  created_at, updated_at,
  categories ( id, slug, name_en, name_ar )
`;

function canUseDevPreview(): boolean {
  return !isSupabaseConfigured && !supabaseEnv.isProduction;
}

function unconfiguredProductionError(): string {
  return 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
}

function sanitizeSearchTerm(input: string): string {
  return input
    .trim()
    .replace(/[%_(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

function mapSupabaseProduct(raw: Record<string, unknown>): Product {
  const categoryObj = Array.isArray(raw.categories)
    ? (raw.categories[0] as Record<string, unknown> | undefined)
    : (raw.categories as Record<string, unknown> | undefined);

  const categorySlug =
    typeof categoryObj?.slug === 'string' ? categoryObj.slug : undefined;
  const imagePath =
    typeof raw.image_path === 'string' && raw.image_path.trim().length > 0
      ? raw.image_path.trim()
      : null;

  return {
    id: String(raw.id),
    category_id: String(raw.category_id ?? ''),
    name_ar: String(raw.name_ar ?? raw.name_en ?? ''),
    name_en: String(raw.name_en ?? raw.name_ar ?? ''),
    description_ar: String(raw.description_ar ?? ''),
    description_en: String(raw.description_en ?? ''),
    price: Number(raw.price ?? 0),
    currency: typeof raw.currency === 'string' && raw.currency.trim() ? raw.currency.trim() : 'USD',
    stock_quantity: Math.max(0, Math.floor(Number(raw.stock_quantity ?? 0))),
    image_path: imagePath,
    image_url: resolveProductImageUrl(imagePath, categorySlug),
    is_active: Boolean(raw.is_active),
    sort_order: Number(raw.sort_order ?? 0),
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? raw.created_at ?? new Date().toISOString()),
    category: categoryObj
      ? {
          id: String(categoryObj.id),
          slug: String(categoryObj.slug),
          name_en: String(categoryObj.name_en),
          name_ar: String(categoryObj.name_ar),
        }
      : undefined,
  };
}

function applyPreviewFiltersAndPagination(
  products: Product[],
  params: ProductQueryParams
): PaginatedServiceResult<Product> {
  let result = products.filter((p) => p.is_active);

  if (params.categorySlug && params.categorySlug !== 'all') {
    result = result.filter((p) => p.category?.slug === params.categorySlug);
  }

  if (params.search && params.search.trim().length > 0) {
    const q = params.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.name_en.toLowerCase().includes(q) ||
        p.name_ar.toLowerCase().includes(q) ||
        p.description_en.toLowerCase().includes(q) ||
        p.description_ar.toLowerCase().includes(q)
    );
  }

  switch (params.sort) {
    case 'price_asc':
      result = [...result].sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      result = [...result].sort((a, b) => b.price - a.price);
      break;
    case 'latest':
      result = [...result].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
    case 'order':
    default:
      result = [...result].sort((a, b) => a.sort_order - b.sort_order);
      break;
  }

  const totalCount = result.length;
  const pageSize = Math.max(1, params.limit ?? params.pageSize ?? DEFAULT_PAGE_SIZE);
  const page = Math.max(1, params.page ?? 1);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    data: result.slice(start, start + pageSize),
    totalCount,
    page: safePage,
    pageSize,
    totalPages,
    source: 'preview',
    error: null,
  };
}

/**
 * Fetches active public categories ordered by sort_order ASC.
 */
export async function getCategories(): Promise<ServiceResult<Category[]>> {
  if (!isSupabaseConfigured || !supabase) {
    if (!canUseDevPreview()) {
      return { data: [], source: 'supabase', error: unconfiguredProductionError() };
    }
    return {
      data: PREVIEW_CATEGORIES.filter((c) => c.is_active).sort(
        (a, b) => a.sort_order - b.sort_order
      ),
      source: 'preview',
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(CATEGORY_SELECT_COLUMNS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: formatSupabaseError(error, 'Failed to load categories from Supabase.'),
      };
    }

    return {
      data: (data ?? []) as Category[],
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: [],
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading categories.',
    };
  }
}

/**
 * Fetches paginated active products from Supabase using the exact existing columns.
 */
export async function getProducts(
  params: ProductQueryParams = {}
): Promise<PaginatedServiceResult<Product>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, params.limit ?? params.pageSize ?? DEFAULT_PAGE_SIZE);

  if (!isSupabaseConfigured || !supabase) {
    if (!canUseDevPreview()) {
      return {
        data: [],
        totalCount: 0,
        page,
        pageSize,
        totalPages: 1,
        source: 'supabase',
        error: unconfiguredProductionError(),
      };
    }
    return applyPreviewFiltersAndPagination(PREVIEW_PRODUCTS, params);
  }

  try {
    let categoryIdFilter: string | null = null;
    if (params.categorySlug && params.categorySlug !== 'all') {
      const { data: catRow, error: catErr } = await supabase
        .from('categories')
        .select('id')
        .eq('slug', params.categorySlug)
        .eq('is_active', true)
        .maybeSingle();

      if (catErr) {
        return {
          data: [],
          totalCount: 0,
          page,
          pageSize,
          totalPages: 1,
          source: 'supabase',
          error: formatSupabaseError(catErr, 'Failed to resolve category filter.'),
        };
      }

      if (!catRow) {
        return {
          data: [],
          totalCount: 0,
          page,
          pageSize,
          totalPages: 1,
          source: 'supabase',
          error: null,
        };
      }
      categoryIdFilter = catRow.id;
    }

    let query = supabase
      .from('products')
      .select(PRODUCT_SELECT_COLUMNS, { count: 'exact' })
      .eq('is_active', true);

    if (categoryIdFilter) {
      query = query.eq('category_id', categoryIdFilter);
    }

    if (params.search && params.search.trim().length > 0) {
      const cleanTerm = sanitizeSearchTerm(params.search);
      if (cleanTerm) {
        const pattern = `%${cleanTerm}%`;
        query = query.or(`name_en.ilike.${pattern},name_ar.ilike.${pattern}`);
      }
    }

    switch (params.sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'latest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'order':
      default:
        query = query
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: false });
        break;
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, count, error } = await query.range(from, to);

    if (error) {
      return {
        data: [],
        totalCount: 0,
        page,
        pageSize,
        totalPages: 1,
        source: 'supabase',
        error: formatSupabaseError(error, 'Failed to load products from Supabase.'),
      };
    }

    const mapped = (data ?? []).map((row) =>
      mapSupabaseProduct(row as unknown as Record<string, unknown>)
    );
    const totalCount = count ?? mapped.length;
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

    return {
      data: mapped,
      totalCount,
      page,
      pageSize,
      totalPages,
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: [],
      totalCount: 0,
      page,
      pageSize,
      totalPages: 1,
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading products.',
    };
  }
}

/**
 * Fetches priority active products ordered by sort_order ASC.
 */
export async function getFeaturedProducts(limit = 6): Promise<ServiceResult<Product[]>> {
  const res = await getProducts({
    sort: 'order',
    page: 1,
    pageSize: limit,
  });

  return {
    data: res.data,
    source: res.source,
    error: res.error,
  };
}

/**
 * Fetches paginated active products belonging to a category slug.
 */
export async function getProductsByCategory(
  categorySlug: string,
  options: { page?: number; pageSize?: number; sort?: ProductSortOption } = {}
): Promise<PaginatedServiceResult<Product>> {
  return getProducts({
    categorySlug,
    page: options.page ?? 1,
    pageSize: options.pageSize ?? DEFAULT_PAGE_SIZE,
    sort: options.sort ?? 'order',
  });
}

/**
 * Searches active products by Arabic and English product names.
 */
export async function searchProducts(
  queryText: string,
  options: {
    categorySlug?: string;
    page?: number;
    pageSize?: number;
    sort?: ProductSortOption;
  } = {}
): Promise<PaginatedServiceResult<Product>> {
  return getProducts({
    search: queryText,
    categorySlug: options.categorySlug,
    page: options.page ?? 1,
    pageSize: options.pageSize ?? DEFAULT_PAGE_SIZE,
    sort: options.sort ?? 'order',
  });
}

/**
 * Fetches a single active product by its exact `id`.
 */
export async function getProductById(
  productId: string
): Promise<ServiceResult<Product | null>> {
  const cleanId = productId.trim();
  if (!cleanId) {
    return {
      data: null,
      source: isSupabaseConfigured ? 'supabase' : 'preview',
      error: null,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    if (!canUseDevPreview()) {
      return { data: null, source: 'supabase', error: unconfiguredProductionError() };
    }
    const match = PREVIEW_PRODUCTS.find((p) => p.is_active && p.id === cleanId);
    return {
      data: match ?? null,
      source: 'preview',
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('products')
      .select(PRODUCT_SELECT_COLUMNS)
      .eq('is_active', true)
      .eq('id', cleanId)
      .maybeSingle();

    if (error) {
      return {
        data: null,
        source: 'supabase',
        error: formatSupabaseError(error, 'Failed to load product details from Supabase.'),
      };
    }

    return {
      data: data ? mapSupabaseProduct(data as unknown as Record<string, unknown>) : null,
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading product details.',
    };
  }
}
