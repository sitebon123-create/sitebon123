export type Language = 'en' | 'ar';

export type DataSource = 'supabase' | 'preview';

export type StockStatus = 'in_stock' | 'limited' | 'out_of_stock';

export const ORDER_STATUSES = [
  'pending_confirmation',
  'awaiting_payment',
  'payment_submitted',
  'paid',
  'processing',
  'fulfilled',
  'cancelled',
  'rejected',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function isValidOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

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

export interface CustomerProfile {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name_ar_snapshot: string;
  product_name_en_snapshot: string;
  image_path_snapshot: string | null;
  image_url: string;
  unit_price: number;
  currency: string;
  quantity: number;
  line_total: number;
  created_at: string;
}

/** Customer-safe order projection: never includes internal `admin_note`. */
export interface CustomerOrderRecord {
  id: string;
  order_number: string;
  customer_user_id: string;
  status: OrderStatus;
  currency: string;
  subtotal: number;
  total_amount: number;
  customer_note: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

/** Admin order projection: enriches order data with notes loaded via `get_admin_order_notes` RPC. */
export interface AdminOrderRecord extends CustomerOrderRecord {
  admin_note: string | null;
  customer_profile?: CustomerProfile | null;
}

export interface CreateOrderRpcItem {
  product_id: string;
  quantity: number;
}

export interface CreateOrderRpcResult {
  orderId: string;
  orderNumber: string;
  totalAmount: number;
  currency: string;
  status: OrderStatus;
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

export interface AdminOrderUpdateInput {
  status: OrderStatus;
  admin_note?: string | null;
}

export function deriveStockStatus(stockQuantity: number): StockStatus {
  if (stockQuantity <= 0) return 'out_of_stock';
  if (stockQuantity <= 5) return 'limited';
  return 'in_stock';
}
