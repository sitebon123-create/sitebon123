export type Language = 'en' | 'ar';

export type StockStatus = 'in_stock' | 'limited' | 'out_of_stock';

export type UserRole = 'customer' | 'admin';

export type DataSource = 'supabase' | 'preview';

export type OrderStatus =
  | 'pending_manual'
  | 'awaiting_payment'
  | 'paid'
  | 'processing'
  | 'fulfilled'
  | 'cancelled'
  | 'refunded';

export type FulfillmentChannel =
  | 'telegram_manual'
  | 'auto_inventory'
  | 'distributor_api';

export type DeliveryType =
  | 'manual_telegram'
  | 'auto_inventory'
  | 'distributor_api';

export type PaymentMethod =
  | 'manual_telegram'
  | 'usdt_bep20'
  | 'binance_pay'
  | 'other';

export interface DurationOption {
  label_en: string;
  label_ar: string;
  price: number;
  compare_at_price?: number | null;
}

export interface Category {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  image_url: string;
  icon_name: string;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
}

export interface ProductImageRecord {
  id: string;
  product_id: string;
  image_url: string;
  alt_en: string;
  alt_ar: string;
  sort_order: number;
}

export interface Product {
  id: string;
  slug: string;
  sku: string | null;
  name_en: string;
  name_ar: string;
  description_en: string;
  description_ar: string;
  features_en: string[];
  features_ar: string[];
  price: number;
  compare_at_price: number | null;
  category_id: string;
  category?: Pick<Category, 'id' | 'slug' | 'name_en' | 'name_ar'>;
  image_url: string;
  image_path?: string | null;
  gallery?: ProductImageRecord[];
  duration: string;
  duration_options: DurationOption[];
  stock_status: StockStatus;
  is_featured: boolean;
  is_best_seller: boolean;
  is_active: boolean;
  popularity_score: number;
  delivery_type: DeliveryType;
  created_at: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  role: UserRole;
  preferred_language: Language;
  telegram_username: string | null;
  created_at: string;
}

export interface CustomerRecord {
  id: string;
  profile_id: string | null;
  full_name: string;
  email: string | null;
  telegram_username: string | null;
  preferred_language: Language;
  notes: string;
  created_at: string;
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_snapshot: string;
  selected_duration: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  delivery_status: 'pending' | 'delivered' | 'failed';
}

export interface OrderRecord {
  id: string;
  order_number: string;
  customer_id: string | null;
  status: OrderStatus;
  fulfillment_channel: FulfillmentChannel;
  payment_method: PaymentMethod;
  payment_tx_hash: string | null;
  currency: string;
  subtotal: number;
  total_amount: number;
  telegram_handle: string | null;
  customer_notes: string;
  admin_notes: string;
  created_at: string;
  items?: OrderItemRecord[];
}

export interface StoreSettings {
  id: string;
  store_name: string;
  telegram_handle: string;
  support_hours_en: string;
  support_hours_ar: string;
  announcement_en: string;
  announcement_ar: string;
  announcement_enabled: boolean;
  default_currency: string;
  default_language: Language;
  usdt_bep20_enabled: boolean;
  auto_delivery_enabled: boolean;
  updated_at?: string;
}

export type ProductSortOption =
  | 'featured'
  | 'popular'
  | 'price_asc'
  | 'price_desc'
  | 'latest';

export interface ProductQueryParams {
  categorySlug?: string;
  search?: string;
  sort?: ProductSortOption;
  featuredOnly?: boolean;
  bestSellersOnly?: boolean;
  limit?: number;
  page?: number;
  pageSize?: number;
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
  name_en: string;
  name_ar: string;
  slug: string;
  sku?: string;
  description_en: string;
  description_ar: string;
  features_en: string[];
  features_ar: string[];
  price: number;
  compare_at_price: number | null;
  category_id: string;
  image_url: string;
  image_path?: string | null;
  duration: string;
  duration_options?: DurationOption[];
  stock_status: StockStatus;
  is_featured: boolean;
  is_best_seller: boolean;
  is_active: boolean;
}

export interface CategoryMutationInput {
  name_en: string;
  name_ar: string;
  slug: string;
  description_en: string;
  description_ar: string;
  image_url: string;
  icon_name: string;
  display_order: number;
  is_active: boolean;
}
