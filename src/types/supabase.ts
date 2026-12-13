export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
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
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_en: string;
          name_ar: string;
          description_en?: string;
          description_ar?: string;
          image_url?: string;
          icon_name?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name_en?: string;
          name_ar?: string;
          description_en?: string;
          description_ar?: string;
          image_url?: string;
          icon_name?: string;
          display_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          slug: string;
          sku: string | null;
          name_en: string;
          name_ar: string;
          description_en: string;
          description_ar: string;
          features_en: Json;
          features_ar: Json;
          price: number;
          compare_at_price: number | null;
          category_id: string;
          image_url: string;
          image_path: string | null;
          duration: string;
          duration_options: Json;
          stock_status: 'in_stock' | 'limited' | 'out_of_stock';
          is_featured: boolean;
          is_best_seller: boolean;
          is_active: boolean;
          popularity_score: number;
          delivery_type: 'manual_telegram' | 'auto_inventory' | 'distributor_api';
          external_provider_sku: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          sku?: string | null;
          name_en: string;
          name_ar: string;
          description_en?: string;
          description_ar?: string;
          features_en?: Json;
          features_ar?: Json;
          price: number;
          compare_at_price?: number | null;
          category_id: string;
          image_url?: string;
          image_path?: string | null;
          duration?: string;
          duration_options?: Json;
          stock_status?: 'in_stock' | 'limited' | 'out_of_stock';
          is_featured?: boolean;
          is_best_seller?: boolean;
          is_active?: boolean;
          popularity_score?: number;
          delivery_type?: 'manual_telegram' | 'auto_inventory' | 'distributor_api';
          external_provider_sku?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          sku?: string | null;
          name_en?: string;
          name_ar?: string;
          description_en?: string;
          description_ar?: string;
          features_en?: Json;
          features_ar?: Json;
          price?: number;
          compare_at_price?: number | null;
          category_id?: string;
          image_url?: string;
          image_path?: string | null;
          duration?: string;
          duration_options?: Json;
          stock_status?: 'in_stock' | 'limited' | 'out_of_stock';
          is_featured?: boolean;
          is_best_seller?: boolean;
          is_active?: boolean;
          popularity_score?: number;
          delivery_type?: 'manual_telegram' | 'auto_inventory' | 'distributor_api';
          external_provider_sku?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'products_category_id_fkey';
            columns: ['category_id'];
            isOneToOne: false;
            referencedRelation: 'categories';
            referencedColumns: ['id'];
          }
        ];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          image_url: string;
          alt_en: string;
          alt_ar: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          image_url: string;
          alt_en?: string;
          alt_ar?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          image_url?: string;
          alt_en?: string;
          alt_ar?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'product_images_product_id_fkey';
            columns: ['product_id'];
            isOneToOne: false;
            referencedRelation: 'products';
            referencedColumns: ['id'];
          }
        ];
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: 'customer' | 'admin';
          preferred_language: 'en' | 'ar';
          telegram_username: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: 'customer' | 'admin';
          preferred_language?: 'en' | 'ar';
          telegram_username?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          role?: 'customer' | 'admin';
          preferred_language?: 'en' | 'ar';
          telegram_username?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          id: string;
          profile_id: string | null;
          full_name: string;
          email: string | null;
          telegram_username: string | null;
          telegram_user_id: number | null;
          preferred_language: 'en' | 'ar';
          notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id?: string | null;
          full_name?: string;
          email?: string | null;
          telegram_username?: string | null;
          telegram_user_id?: number | null;
          preferred_language?: 'en' | 'ar';
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          profile_id?: string | null;
          full_name?: string;
          email?: string | null;
          telegram_username?: string | null;
          telegram_user_id?: number | null;
          preferred_language?: 'en' | 'ar';
          notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_id: string | null;
          status:
            | 'pending_manual'
            | 'awaiting_payment'
            | 'paid'
            | 'processing'
            | 'fulfilled'
            | 'cancelled'
            | 'refunded';
          fulfillment_channel:
            | 'telegram_manual'
            | 'auto_inventory'
            | 'distributor_api';
          payment_method:
            | 'manual_telegram'
            | 'usdt_bep20'
            | 'binance_pay'
            | 'other';
          payment_tx_hash: string | null;
          payment_verified_at: string | null;
          currency: string;
          subtotal: number;
          total_amount: number;
          telegram_handle: string | null;
          customer_notes: string;
          admin_notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          customer_id?: string | null;
          status?:
            | 'pending_manual'
            | 'awaiting_payment'
            | 'paid'
            | 'processing'
            | 'fulfilled'
            | 'cancelled'
            | 'refunded';
          fulfillment_channel?:
            | 'telegram_manual'
            | 'auto_inventory'
            | 'distributor_api';
          payment_method?:
            | 'manual_telegram'
            | 'usdt_bep20'
            | 'binance_pay'
            | 'other';
          payment_tx_hash?: string | null;
          payment_verified_at?: string | null;
          currency?: string;
          subtotal?: number;
          total_amount?: number;
          telegram_handle?: string | null;
          customer_notes?: string;
          admin_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          order_number?: string;
          customer_id?: string | null;
          status?:
            | 'pending_manual'
            | 'awaiting_payment'
            | 'paid'
            | 'processing'
            | 'fulfilled'
            | 'cancelled'
            | 'refunded';
          fulfillment_channel?:
            | 'telegram_manual'
            | 'auto_inventory'
            | 'distributor_api';
          payment_method?:
            | 'manual_telegram'
            | 'usdt_bep20'
            | 'binance_pay'
            | 'other';
          payment_tx_hash?: string | null;
          payment_verified_at?: string | null;
          currency?: string;
          subtotal?: number;
          total_amount?: number;
          telegram_handle?: string | null;
          customer_notes?: string;
          admin_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name_snapshot: string;
          selected_duration: string;
          unit_price: number;
          quantity: number;
          line_total: number;
          delivery_status: 'pending' | 'delivered' | 'failed';
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name_snapshot: string;
          selected_duration?: string;
          unit_price: number;
          quantity?: number;
          line_total: number;
          delivery_status?: 'pending' | 'delivered' | 'failed';
          created_at?: string;
        };
        Update: {
          id?: string;
          order_id?: string;
          product_id?: string | null;
          product_name_snapshot?: string;
          selected_duration?: string;
          unit_price?: number;
          quantity?: number;
          line_total?: number;
          delivery_status?: 'pending' | 'delivered' | 'failed';
          created_at?: string;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: string;
          store_name: string;
          telegram_handle: string;
          support_hours_en: string;
          support_hours_ar: string;
          announcement_en: string;
          announcement_ar: string;
          announcement_enabled: boolean;
          default_currency: string;
          default_language: 'en' | 'ar';
          usdt_bep20_enabled: boolean;
          auto_delivery_enabled: boolean;
          updated_at: string;
        };
        Insert: {
          id?: string;
          store_name?: string;
          telegram_handle?: string;
          support_hours_en?: string;
          support_hours_ar?: string;
          announcement_en?: string;
          announcement_ar?: string;
          announcement_enabled?: boolean;
          default_currency?: string;
          default_language?: 'en' | 'ar';
          usdt_bep20_enabled?: boolean;
          auto_delivery_enabled?: boolean;
          updated_at?: string;
        };
        Update: {
          id?: string;
          store_name?: string;
          telegram_handle?: string;
          support_hours_en?: string;
          support_hours_ar?: string;
          announcement_en?: string;
          announcement_ar?: string;
          announcement_enabled?: boolean;
          default_currency?: string;
          default_language?: 'en' | 'ar';
          usdt_bep20_enabled?: boolean;
          auto_delivery_enabled?: boolean;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
