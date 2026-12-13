export type Language = 'en' | 'ar';

export type DataSource = 'supabase' | 'preview';

export type StockStatus = 'in_stock' | 'limited' | 'out_of_stock';

export interface AdminUserRecord {
  user_id: string;
}

export interface Category {
  id: string;
  name_ar: string;
  name_en: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  price: number;
  currency: string;
  stock_quantity: number;
  image_path: string | null;
  /** Resolved browser-ready URL from Supabase Storage `product-images` getPublicUrl() */
  image_url: string;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  category?: Pick<Category, 'id' | 'slug' | 'name_en' | 'name_ar'>;
}

export type ProductSortOption = 'order' | 'price_asc' | 'price_desc' | 'latest';

export interface ProductQueryParams {
  categorySlug?: string;
  search?: string;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
  limit?: number;
}

export interface ServiceResult<T> {
  data: T;
  source: DataSource;
  error: string | null;
}

export interface PaginatedServiceResult<T> {
  data: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  source: DataSource;
  error: string | null;
}

export interface ProductMutationInput {
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  price: number;
  currency: string;
  stock_quantity: number;
  image_path: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface CategoryUpdateInput {
  name_ar: string;
  name_en: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
}

export function deriveStockStatus(stockQuantity: number): StockStatus {
  if (stockQuantity <= 0) return 'out_of_stock';
  if (stockQuantity <= 5) return 'limited';
  return 'in_stock';
}
