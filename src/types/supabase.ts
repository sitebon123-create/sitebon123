/**
 * Exact Supabase database types matching the already-provisioned BuraqFlow schema:
 * - public.admin_users
 * - public.categories
 * - public.products
 * - public.customer_profiles
 * - public.orders
 * - public.order_items
 * - public.gift_offers
 * - public.gift_requests
 * - RPC: public.create_customer_order(p_items jsonb, p_customer_note text)
 * - RPC: public.get_admin_order_notes()
 * - RPC: public.get_admin_order_customer_details()
 * - RPC: public.create_gift_request(p_gift_offer_id uuid, p_request_data jsonb)
 * - RPC: public.get_admin_gift_request_notes()
 * - storage bucket: product-images
 */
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
      admin_users: {
        Row: {
          user_id: string;
        };
        Insert: {
          user_id: string;
        };
        Update: {
          user_id?: string;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name_ar: string;
          name_en: string;
          slug: string;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name_ar: string;
          name_en: string;
          slug: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name_ar?: string;
          name_en?: string;
          slug?: string;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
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
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          name_ar: string;
          name_en: string;
          description_ar?: string;
          description_en?: string;
          price: number;
          currency?: string;
          stock_quantity?: number;
          image_path?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          category_id?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string;
          description_en?: string;
          price?: number;
          currency?: string;
          stock_quantity?: number;
          image_path?: string | null;
          is_active?: boolean;
          sort_order?: number;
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
      customer_profiles: {
        Row: {
          user_id: string;
          full_name: string | null;
          phone: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          full_name?: string | null;
          phone?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string | null;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          customer_user_id: string;
          status: string;
          currency: string;
          subtotal: number;
          total_amount: number;
          customer_note: string | null;
          admin_note: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          customer_user_id: string;
          status?: string;
          currency?: string;
          subtotal?: number;
          total_amount?: number;
          customer_note?: string | null;
          admin_note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: string;
          admin_note?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name_ar_snapshot: string;
          product_name_en_snapshot: string;
          image_path_snapshot: string | null;
          unit_price: number;
          currency: string;
          quantity: number;
          line_total: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_name_ar_snapshot: string;
          product_name_en_snapshot: string;
          image_path_snapshot?: string | null;
          unit_price: number;
          currency: string;
          quantity: number;
          line_total: number;
          created_at?: string;
        };
        Update: {
          id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['id'];
          }
        ];
      };
      gift_offers: {
        Row: {
          id: string;
          name_ar: string;
          name_en: string;
          description_ar: string;
          description_en: string;
          benefit_ar: string;
          benefit_en: string;
          image_url: string | null;
          form_fields: Json;
          processing_time_hours: number;
          max_requests: number | null;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name_ar: string;
          name_en: string;
          description_ar?: string;
          description_en?: string;
          benefit_ar?: string;
          benefit_en?: string;
          image_url?: string | null;
          form_fields?: Json;
          processing_time_hours?: number;
          max_requests?: number | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string;
          description_en?: string;
          benefit_ar?: string;
          benefit_en?: string;
          image_url?: string | null;
          form_fields?: Json;
          processing_time_hours?: number;
          max_requests?: number | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      gift_requests: {
        Row: {
          id: string;
          gift_offer_id: string;
          user_id: string;
          account_email: string;
          gift_name_ar_snapshot: string;
          gift_name_en_snapshot: string;
          request_data: Json;
          status: string;
          admin_note: string | null;
          created_at: string;
          updated_at: string;
          processed_at: string | null;
          invitation_sent_at: string | null;
          activated_at: string | null;
        };
        Insert: {
          id?: string;
          gift_offer_id: string;
          user_id: string;
          account_email: string;
          gift_name_ar_snapshot: string;
          gift_name_en_snapshot: string;
          request_data?: Json;
          status?: string;
          admin_note?: string | null;
          created_at?: string;
          updated_at?: string;
          processed_at?: string | null;
          invitation_sent_at?: string | null;
          activated_at?: string | null;
        };
        Update: {
          status?: string;
          admin_note?: string | null;
          updated_at?: string;
          processed_at?: string | null;
          invitation_sent_at?: string | null;
          activated_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'gift_requests_gift_offer_id_fkey';
            columns: ['gift_offer_id'];
            isOneToOne: false;
            referencedRelation: 'gift_offers';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_customer_order: {
        Args: {
          p_items: Json;
          p_customer_note?: string | null;
        };
        Returns: Json;
      };
      get_admin_order_notes: {
        Args: Record<string, never>;
        Returns: {
          order_id: string;
          admin_note: string | null;
        }[];
      };
      get_admin_order_customer_details: {
        Args: Record<string, never>;
        Returns: {
          order_id: string;
          customer_user_id: string;
          customer_email: string | null;
          customer_full_name: string | null;
          customer_phone: string | null;
        }[];
      };
      create_gift_request: {
        Args: {
          p_gift_offer_id: string;
          p_request_data: Json;
        };
        Returns: {
          id: string;
          gift_offer_id: string;
          user_id: string;
          account_email: string;
          gift_name_ar_snapshot: string;
          gift_name_en_snapshot: string;
          request_data: Json;
          status: string;
          created_at: string;
          updated_at: string;
          processed_at: string | null;
          invitation_sent_at: string | null;
          activated_at: string | null;
        }[];
      };
      get_admin_gift_request_notes: {
        Args: Record<string, never>;
        Returns: {
          request_id: string;
          admin_note: string | null;
        }[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
