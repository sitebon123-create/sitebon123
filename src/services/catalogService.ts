import { STORE_CONFIG } from '../config/store';
import {
  PREVIEW_CATEGORIES,
  PREVIEW_PRODUCTS,
  PREVIEW_STORE_SETTINGS,
} from '../data/previewCatalog';
import { isSupabaseConfigured, supabase, supabaseEnv } from '../lib/supabase';
import type {
  Category,
  DurationOption,
  PaginatedServiceResult,
  Product,
  ProductImageRecord,
  ProductQueryParams,
  ProductSortOption,
  ServiceResult,
  StoreSettings,
} from '../types/database';

const DEFAULT_PAGE_SIZE = 9;

const PRODUCT_SELECT_COLUMNS = `
  id, slug, sku, name_en, name_ar, description_en, description_ar,
  features_en, features_ar, price, compare_at_price, category_id,
  image_url, image_path, duration, duration_options, stock_status, is_featured,
  is_best_seller, is_active, popularity_score, delivery_type, created_at, updated_at,
  categories ( id, slug, name_en, name_ar )
`;

function canUseDevPreview(): boolean {
  // Never silently fall back to preview data in production builds
  return !isSupabaseConfigured && !supabaseEnv.isProduction;
}

function unconfiguredProductionError(): string {
  return 'Supabase is not configured for production. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';
}

/**
 * Sanitizes free-text search terms for PostgREST `.or()` ilike filters so
 * commas, parentheses, or wildcards cannot corrupt filter syntax.
 */
function sanitizeSearchTerm(input: string): string {
  return input
    .trim()
    .replace(/[%_(),]/g, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, 80);
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function normalizeDurationOptions(
  value: unknown,
  fallbackDuration: string,
  fallbackPrice: number,
  fallbackCompare: number | null
): DurationOption[] {
  if (Array.isArray(value) && value.length > 0) {
    const valid = value.filter(
      (item): item is DurationOption =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as DurationOption).label_en === 'string' &&
        typeof (item as DurationOption).price === 'number'
    );
    if (valid.length > 0) return valid;
  }
  return [
    {
      label_en: fallbackDuration || '1 Month',
      label_ar: fallbackDuration || 'شهر واحد',
      price: fallbackPrice,
      compare_at_price: fallbackCompare,
    },
  ];
}

function resolveProductImage(imageUrl: string | null | undefined, categorySlug?: string): string {
  if (imageUrl && imageUrl.trim().length > 0) {
    return imageUrl.trim();
  }
  if (categorySlug && STORE_CONFIG.categoryImages[categorySlug]) {
    return STORE_CONFIG.categoryImages[categorySlug];
  }
  return STORE_CONFIG.categoryImages['other-digital-products'];
}

function mapSupabaseProduct(raw: Record<string, unknown>): Product {
  const categoryObj = Array.isArray(raw.categories)
    ? (raw.categories[0] as Record<string, unknown> | undefined)
    : (raw.categories as Record<string, unknown> | undefined);

  const categorySlug = typeof categoryObj?.slug === 'string' ? categoryObj.slug : undefined;
  const price = Number(raw.price ?? 0);
  const compareAt = raw.compare_at_price != null ? Number(raw.compare_at_price) : null;
  const duration = typeof raw.duration === 'string' ? raw.duration : '1 Month';

  const gallery = Array.isArray(raw.product_images)
    ? (raw.product_images as ProductImageRecord[]).sort((a, b) => a.sort_order - b.sort_order)
    : [];

  return {
    id: String(raw.id),
    slug: String(raw.slug ?? raw.id),
    sku: typeof raw.sku === 'string' ? raw.sku : null,
    name_en: String(raw.name_en ?? ''),
    name_ar: String(raw.name_ar ?? raw.name_en ?? ''),
    description_en: String(raw.description_en ?? ''),
    description_ar: String(raw.description_ar ?? raw.description_en ?? ''),
    features_en: normalizeStringArray(raw.features_en),
    features_ar: normalizeStringArray(raw.features_ar),
    price,
    compare_at_price: compareAt,
    category_id: String(raw.category_id ?? ''),
    category: categoryObj
      ? {
          id: String(categoryObj.id),
          slug: String(categoryObj.slug),
          name_en: String(categoryObj.name_en),
          name_ar: String(categoryObj.name_ar),
        }
      : undefined,
    image_url: resolveProductImage(raw.image_url as string | null, categorySlug),
    image_path: typeof raw.image_path === 'string' ? raw.image_path : null,
    gallery,
    duration,
    duration_options: normalizeDurationOptions(raw.duration_options, duration, price, compareAt),
    stock_status: (raw.stock_status as Product['stock_status']) ?? 'in_stock',
    is_featured: Boolean(raw.is_featured),
    is_best_seller: Boolean(raw.is_best_seller),
    is_active: Boolean(raw.is_active),
    popularity_score: Number(raw.popularity_score ?? 0),
    delivery_type: (raw.delivery_type as Product['delivery_type']) ?? 'manual_telegram',
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : undefined,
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
  if (params.featuredOnly) {
    result = result.filter((p) => p.is_featured);
  }
  if (params.bestSellersOnly) {
    result = result.filter((p) => p.is_best_seller);
  }
  if (params.search && params.search.trim().length > 0) {
    const q = params.search.trim().toLowerCase();
    result = result.filter(
      (p) =>
        p.name_en.toLowerCase().includes(q) ||
        p.name_ar.toLowerCase().includes(q) ||
        p.description_en.toLowerCase().includes(q) ||
        p.description_ar.toLowerCase().includes(q) ||
        (p.sku?.toLowerCase().includes(q) ?? false) ||
        (p.category?.name_en.toLowerCase().includes(q) ?? false) ||
        (p.category?.name_ar.toLowerCase().includes(q) ?? false)
    );
  }

  switch (params.sort) {
    case 'price_asc':
      result = [...result].sort((a, b) => a.price - b.price);
      break;
    case 'price_desc':
      result = [...result].sort((a, b) => b.price - a.price);
      break;
    case 'popular':
      result = [...result].sort((a, b) => b.popularity_score - a.popularity_score);
      break;
    case 'latest':
      result = [...result].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      break;
    case 'featured':
    default:
      result = [...result].sort((a, b) => {
        if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
        return b.popularity_score - a.popularity_score;
      });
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
 * Fetches active categories ordered by display_order ASC.
 */
export async function getCategories(): Promise<ServiceResult<Category[]>> {
  if (!isSupabaseConfigured || !supabase) {
    if (!canUseDevPreview()) {
      return { data: [], source: 'supabase', error: unconfiguredProductionError() };
    }
    return {
      data: PREVIEW_CATEGORIES.filter((c) => c.is_active).sort(
        (a, b) => a.display_order - b.display_order
      ),
      source: 'preview',
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('categories')
      .select(
        'id, slug, name_en, name_ar, description_en, description_ar, image_url, icon_name, display_order, is_active, created_at, updated_at'
      )
      .eq('is_active', true)
      .order('display_order', { ascending: true });

    if (error) {
      return {
        data: [],
        source: 'supabase',
        error: error.message || 'Failed to load categories from Supabase.',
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
 * Fetches paginated active products from Supabase with filtering, sorting, and search.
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
          error: catErr.message || 'Failed to resolve category filter.',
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

    if (params.featuredOnly) {
      query = query.eq('is_featured', true);
    }

    if (params.bestSellersOnly) {
      query = query.eq('is_best_seller', true);
    }

    if (params.search && params.search.trim().length > 0) {
      const cleanTerm = sanitizeSearchTerm(params.search);
      if (cleanTerm) {
        const pattern = `%${cleanTerm}%`;
        query = query.or(
          `name_en.ilike.${pattern},name_ar.ilike.${pattern},description_en.ilike.${pattern},description_ar.ilike.${pattern},sku.ilike.${pattern}`
        );
      }
    }

    switch (params.sort) {
      case 'price_asc':
        query = query.order('price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('price', { ascending: false });
        break;
      case 'popular':
        query = query.order('popularity_score', { ascending: false });
        break;
      case 'latest':
        query = query.order('created_at', { ascending: false });
        break;
      case 'featured':
      default:
        query = query
          .order('is_featured', { ascending: false })
          .order('popularity_score', { ascending: false });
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
        error: error.message || 'Failed to load products from Supabase.',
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
 * Fetches featured active products directly from Supabase.
 */
export async function getFeaturedProducts(limit = 6): Promise<ServiceResult<Product[]>> {
  const res = await getProducts({
    featuredOnly: true,
    sort: 'featured',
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
 * Fetches active products belonging to a specific category slug with pagination.
 */
export async function getProductsByCategory(
  categorySlug: string,
  options: { page?: number; pageSize?: number; sort?: ProductSortOption } = {}
): Promise<PaginatedServiceResult<Product>> {
  return getProducts({
    categorySlug,
    page: options.page ?? 1,
    pageSize: options.pageSize ?? DEFAULT_PAGE_SIZE,
    sort: options.sort ?? 'featured',
  });
}

/**
 * Searches active products across English & Arabic names, descriptions, and SKU.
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
    sort: options.sort ?? 'featured',
  });
}

/**
 * Fetches a single active product by slug (or UUID fallback) including gallery images.
 */
export async function getProductBySlug(
  slugOrId: string
): Promise<ServiceResult<Product | null>> {
  const cleanKey = slugOrId.trim();
  if (!cleanKey) {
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
    const match = PREVIEW_PRODUCTS.find(
      (p) => p.is_active && (p.slug === cleanKey || p.id === cleanKey)
    );
    return {
      data: match ?? null,
      source: 'preview',
      error: null,
    };
  }

  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      cleanKey
    );

  try {
    const { data, error } = await supabase
      .from('products')
      .select(
        `
        ${PRODUCT_SELECT_COLUMNS},
        product_images ( id, product_id, image_url, alt_en, alt_ar, sort_order )
      `
      )
      .eq('is_active', true)
      .eq(isUuid ? 'id' : 'slug', cleanKey)
      .maybeSingle();

    if (error) {
      return {
        data: null,
        source: 'supabase',
        error: error.message || 'Failed to load product details from Supabase.',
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

/** Backwards-compatible alias for getProductBySlug */
export const getProductByIdOrSlug = getProductBySlug;

export async function getStoreSettings(): Promise<ServiceResult<StoreSettings>> {
  if (!isSupabaseConfigured || !supabase) {
    if (!canUseDevPreview()) {
      return {
        data: PREVIEW_STORE_SETTINGS,
        source: 'supabase',
        error: unconfiguredProductionError(),
      };
    }
    return {
      data: PREVIEW_STORE_SETTINGS,
      source: 'preview',
      error: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return {
        data: PREVIEW_STORE_SETTINGS,
        source: 'supabase',
        error: error.message,
      };
    }

    if (!data) {
      return {
        data: PREVIEW_STORE_SETTINGS,
        source: 'supabase',
        error: null,
      };
    }

    return {
      data: {
        ...PREVIEW_STORE_SETTINGS,
        ...(data as unknown as Partial<StoreSettings>),
      },
      source: 'supabase',
      error: null,
    };
  } catch (err) {
    return {
      data: PREVIEW_STORE_SETTINGS,
      source: 'supabase',
      error: err instanceof Error ? err.message : 'Network error loading store settings.',
    };
  }
}
