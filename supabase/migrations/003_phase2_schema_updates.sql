-- ============================================================================
-- BuraqFlow — Phase 2 Schema Updates & Performance Indexes
-- Migration: 003_phase2_schema_updates.sql
-- ============================================================================
-- Execute in Supabase SQL Editor AFTER 001_initial_schema.sql and
-- 002_seed_initial_data.sql.
-- Safe and idempotent: updates existing tables without duplicating them.
-- ============================================================================

-- 1. Categories: ensure image_url column exists for category visuals
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

-- 2. Products: track Supabase Storage object path for clean image replacement/deletion
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS image_path TEXT;

-- 3. Store Settings: ensure default_language column exists
ALTER TABLE public.store_settings
  ADD COLUMN IF NOT EXISTS default_language TEXT NOT NULL DEFAULT 'en';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'store_settings_default_language_check'
  ) THEN
    ALTER TABLE public.store_settings
      ADD CONSTRAINT store_settings_default_language_check
      CHECK (default_language IN ('en', 'ar'));
  END IF;
END $$;

-- Ensure default store_settings row has default_language populated
UPDATE public.store_settings
SET default_language = 'en'
WHERE id = 'default' AND (default_language IS NULL OR default_language = '');

-- 4. Additional Indexes for Pagination, Sorting, Category Filtering & Slug Lookups
CREATE INDEX IF NOT EXISTS idx_categories_slug
  ON public.categories (slug);

CREATE INDEX IF NOT EXISTS idx_products_slug
  ON public.products (slug);

CREATE INDEX IF NOT EXISTS idx_products_active_created
  ON public.products (is_active, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_products_active_price
  ON public.products (is_active, price ASC);

CREATE INDEX IF NOT EXISTS idx_products_active_best_seller
  ON public.products (is_active, is_best_seller, popularity_score DESC);

-- 5. Verify RLS remains enabled across all public catalog & configuration tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
