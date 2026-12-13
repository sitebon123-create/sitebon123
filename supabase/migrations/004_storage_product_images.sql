-- ============================================================================
-- BuraqFlow — Phase 2 Supabase Storage Configuration & RLS Policies
-- Migration: 004_storage_product_images.sql
-- ============================================================================
-- Execute in Supabase SQL Editor AFTER 003_phase2_schema_updates.sql.
-- Provisions the public-read / admin-write `product-images` storage bucket.
-- ============================================================================

-- 1. Create or update the `product-images` bucket
INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'product-images',
  'product-images',
  true,
  5242880, -- 5 MB maximum upload size
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Storage Object Row Level Security Policies
-- Drop existing policies first so this migration is safely re-runnable
DROP POLICY IF EXISTS "product_images_public_select" ON storage.objects;
DROP POLICY IF EXISTS "product_images_admin_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_admin_update" ON storage.objects;
DROP POLICY IF EXISTS "product_images_admin_delete" ON storage.objects;

-- Public users can read product images from the `product-images` bucket
CREATE POLICY "product_images_public_select"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'product-images');

-- Only authenticated administrators verified in public.profiles can upload images
CREATE POLICY "product_images_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_admin()
  );

-- Only authenticated administrators can replace/update images
CREATE POLICY "product_images_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'product-images'
    AND public.is_admin()
  );

-- Only authenticated administrators can delete images
CREATE POLICY "product_images_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND public.is_admin()
  );
