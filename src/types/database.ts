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

/** Admin order projection: enriches order data with notes and customer details loaded via admin-only RPCs. */
export interface AdminOrderRecord extends CustomerOrderRecord {
  admin_note: string | null;
  customer_email: string | null;
  customer_full_name: string | null;
  customer_phone: string | null;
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
  admin_note?: string;
}

export function deriveStockStatus(stockQuantity: number): StockStatus {
  if (stockQuantity <= 0) return 'out_of_stock';
  if (stockQuantity <= 5) return 'limited';
  return 'in_stock';
}

/* ============================================================================
 * Gift Center Domain Types (`public.gift_offers` & `public.gift_requests`)
 * ========================================================================== */

export const GIFT_REQUEST_STATUSES = [
  'pending',
  'processing',
  'invitation_sent',
  'activated',
  'rejected',
] as const;

export type GiftRequestStatus = (typeof GIFT_REQUEST_STATUSES)[number];

export function isValidGiftRequestStatus(value: string): value is GiftRequestStatus {
  return (GIFT_REQUEST_STATUSES as readonly string[]).includes(value);
}

export type GiftFormFieldType = 'email' | 'text';

export interface GiftFormField {
  key: string;
  label_ar: string;
  label_en: string;
  type: GiftFormFieldType;
  required: boolean;
  placeholder_ar: string;
  placeholder_en: string;
}

export interface GiftOffer {
  id: string;
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  benefit_ar: string;
  benefit_en: string;
  image_url: string | null;
  /** Resolved browser-ready URL when image_url is a Storage path or valid HTTPS URL */
  resolved_image_url: string | null;
  form_fields: GiftFormField[];
  processing_time_hours: number;
  max_requests: number | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

/** Customer-safe gift request projection: never includes internal `admin_note`. */
export interface CustomerGiftRequest {
  id: string;
  gift_offer_id: string;
  user_id: string;
  account_email: string;
  gift_name_ar_snapshot: string;
  gift_name_en_snapshot: string;
  request_data: Record<string, string>;
  status: GiftRequestStatus;
  created_at: string;
  updated_at: string;
  processed_at: string | null;
  invitation_sent_at: string | null;
  activated_at: string | null;
}

/** Admin gift request projection enriched with notes from `get_admin_gift_request_notes` RPC. */
export interface AdminGiftRequest extends CustomerGiftRequest {
  admin_note: string | null;
  customer_profile?: CustomerProfile | null;
}

export interface GiftOfferMutationInput {
  name_ar: string;
  name_en: string;
  description_ar: string;
  description_en: string;
  benefit_ar: string;
  benefit_en: string;
  image_url: string | null;
  form_fields: GiftFormField[];
  processing_time_hours: number;
  max_requests: number | null;
  is_active: boolean;
  sort_order: number;
}

export interface AdminGiftRequestUpdateInput {
  status: GiftRequestStatus;
  admin_note?: string | null;
}

