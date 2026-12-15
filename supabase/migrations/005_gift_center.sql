-- ============================================================================
-- BuraqFlow — Gift Center Database Schema, RLS Policies & Secure RPCs
-- Migration: 005_gift_center.sql
-- ============================================================================
-- Execute this file in Supabase Dashboard -> SQL Editor.
--
-- Prerequisites:
--   - Existing `public.is_admin()` function (used without modification).
--   - Existing `auth.users` table and `product-images` Storage bucket.
--
-- Safety guarantees:
--   - Does NOT modify existing products, categories, orders, order_items,
--     customer_profiles, admin_users, auth hooks, or existing RLS policies.
--   - Enforces RLS on `public.gift_offers` and `public.gift_requests`.
--   - Protects `gift_requests.admin_note` with column-level REVOKE + dedicated
--     admin-only RPC `public.get_admin_gift_request_notes()`.
--   - Enforces concurrency-safe `max_requests` via row-level `FOR UPDATE` lock
--     inside `public.create_gift_request()`.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. Dedicated updated_at trigger helper for Gift Center tables
-- ============================================================================
CREATE OR REPLACE FUNCTION public.gift_center_set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.updated_at := timezone('utc', now());
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Table: public.gift_offers
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gift_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar TEXT NOT NULL CHECK (length(trim(name_ar)) > 0),
  name_en TEXT NOT NULL CHECK (length(trim(name_en)) > 0),
  description_ar TEXT NOT NULL DEFAULT '',
  description_en TEXT NOT NULL DEFAULT '',
  benefit_ar TEXT NOT NULL DEFAULT '',
  benefit_en TEXT NOT NULL DEFAULT '',
  image_url TEXT NULL,
  form_fields JSONB NOT NULL DEFAULT '[]'::jsonb
    CHECK (jsonb_typeof(form_fields) = 'array'),
  processing_time_hours INTEGER NOT NULL DEFAULT 72
    CHECK (processing_time_hours >= 1),
  max_requests INTEGER NULL
    CHECK (max_requests IS NULL OR max_requests >= 1),
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_gift_offers_active_sort
  ON public.gift_offers (is_active, sort_order ASC, created_at DESC);

DROP TRIGGER IF EXISTS set_gift_offers_updated_at ON public.gift_offers;
CREATE TRIGGER set_gift_offers_updated_at
  BEFORE UPDATE ON public.gift_offers
  FOR EACH ROW
  EXECUTE FUNCTION public.gift_center_set_updated_at();

-- ============================================================================
-- 3. Table: public.gift_requests
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.gift_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_offer_id UUID NOT NULL REFERENCES public.gift_offers(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_email TEXT NOT NULL CHECK (length(trim(account_email)) > 0),
  gift_name_ar_snapshot TEXT NOT NULL CHECK (length(trim(gift_name_ar_snapshot)) > 0),
  gift_name_en_snapshot TEXT NOT NULL CHECK (length(trim(gift_name_en_snapshot)) > 0),
  request_data JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(request_data) = 'object'),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'invitation_sent', 'activated', 'rejected')),
  admin_note TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  processed_at TIMESTAMPTZ NULL,
  invitation_sent_at TIMESTAMPTZ NULL,
  activated_at TIMESTAMPTZ NULL,
  CONSTRAINT gift_requests_unique_user_offer UNIQUE (gift_offer_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_gift_requests_user_created
  ON public.gift_requests (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_gift_requests_offer_status
  ON public.gift_requests (gift_offer_id, status);

CREATE INDEX IF NOT EXISTS idx_gift_requests_status_created
  ON public.gift_requests (status, created_at DESC);

-- Automatic status timestamp maintenance on every status update
CREATE OR REPLACE FUNCTION public.gift_requests_handle_status_timestamps()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_now TIMESTAMPTZ := timezone('utc', now());
BEGIN
  NEW.updated_at := v_now;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NEW.status = 'processing' THEN
      NEW.processed_at := COALESCE(NEW.processed_at, v_now);
    ELSIF NEW.status = 'invitation_sent' THEN
      NEW.processed_at := COALESCE(NEW.processed_at, v_now);
      NEW.invitation_sent_at := v_now;
    ELSIF NEW.status = 'activated' THEN
      NEW.processed_at := COALESCE(NEW.processed_at, v_now);
      NEW.activated_at := v_now;
    ELSIF NEW.status = 'rejected' THEN
      NEW.processed_at := COALESCE(NEW.processed_at, v_now);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS set_gift_requests_status_timestamps ON public.gift_requests;
CREATE TRIGGER set_gift_requests_status_timestamps
  BEFORE UPDATE ON public.gift_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.gift_requests_handle_status_timestamps();

-- ============================================================================
-- 4. Row Level Security & Column-Level Hardening
-- ============================================================================
ALTER TABLE public.gift_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_requests ENABLE ROW LEVEL SECURITY;

-- Table privileges: customers read active gift_offers and their own gift_requests
-- (excluding admin_note); customers can NEVER directly INSERT or DELETE gift_requests.
REVOKE ALL ON public.gift_offers FROM anon, authenticated;
GRANT SELECT ON public.gift_offers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.gift_offers TO authenticated;

REVOKE ALL ON public.gift_requests FROM anon, authenticated;
GRANT SELECT (
  id,
  gift_offer_id,
  user_id,
  account_email,
  gift_name_ar_snapshot,
  gift_name_en_snapshot,
  request_data,
  status,
  created_at,
  updated_at,
  processed_at,
  invitation_sent_at,
  activated_at
) ON public.gift_requests TO authenticated;
GRANT UPDATE (status, admin_note) ON public.gift_requests TO authenticated;

-- RLS Policies: public.gift_offers
DROP POLICY IF EXISTS "gift_offers_select_active_or_admin" ON public.gift_offers;
CREATE POLICY "gift_offers_select_active_or_admin"
  ON public.gift_offers
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "gift_offers_admin_insert" ON public.gift_offers;
CREATE POLICY "gift_offers_admin_insert"
  ON public.gift_offers
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gift_offers_admin_update" ON public.gift_offers;
CREATE POLICY "gift_offers_admin_update"
  ON public.gift_offers
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gift_offers_admin_delete" ON public.gift_offers;
CREATE POLICY "gift_offers_admin_delete"
  ON public.gift_offers
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- RLS Policies: public.gift_requests
DROP POLICY IF EXISTS "gift_requests_select_own_or_admin" ON public.gift_requests;
CREATE POLICY "gift_requests_select_own_or_admin"
  ON public.gift_requests
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "gift_requests_admin_update" ON public.gift_requests;
CREATE POLICY "gift_requests_admin_update"
  ON public.gift_requests
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- 5. Secure RPC: public.create_gift_request(p_gift_offer_id, p_request_data)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_gift_request(
  p_gift_offer_id UUID,
  p_request_data JSONB
)
RETURNS TABLE (
  id UUID,
  gift_offer_id UUID,
  user_id UUID,
  account_email TEXT,
  gift_name_ar_snapshot TEXT,
  gift_name_en_snapshot TEXT,
  request_data JSONB,
  status TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  processed_at TIMESTAMPTZ,
  invitation_sent_at TIMESTAMPTZ,
  activated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_user_id UUID;
  v_account_email TEXT;
  v_email_confirmed_at TIMESTAMPTZ;
  v_offer public.gift_offers%ROWTYPE;
  v_existing_count INTEGER;
  v_field JSONB;
  v_key TEXT;
  v_type TEXT;
  v_required BOOLEAN;
  v_raw_val JSONB;
  v_str_val TEXT;
  v_allowed_keys TEXT[] := ARRAY[]::TEXT[];
  v_submitted_key TEXT;
  v_sanitized_data JSONB := '{}'::jsonb;
  v_inserted public.gift_requests%ROWTYPE;
BEGIN
  -- 1. Extract authenticated user ID strictly from Supabase session
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit a gift request.'
      USING ERRCODE = '42501';
  END IF;

  -- 2. Read authoritative account email and confirmation state from auth.users
  SELECT u.email, u.email_confirmed_at
  INTO v_account_email, v_email_confirmed_at
  FROM auth.users u
  WHERE u.id = v_user_id
    AND u.deleted_at IS NULL;

  IF v_account_email IS NULL OR length(trim(v_account_email)) = 0 THEN
    RAISE EXCEPTION 'Unable to verify your account email address.'
      USING ERRCODE = '42501';
  END IF;

  IF v_email_confirmed_at IS NULL AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Please confirm your email address before requesting a gift.'
      USING ERRCODE = '42501';
  END IF;

  -- 3. Validate input payload structure
  IF p_gift_offer_id IS NULL THEN
    RAISE EXCEPTION 'A valid gift offer ID is required.'
      USING ERRCODE = '22023';
  END IF;

  IF p_request_data IS NULL OR jsonb_typeof(p_request_data) <> 'object' THEN
    RAISE EXCEPTION 'Request data must be a valid JSON object.'
      USING ERRCODE = '22023';
  END IF;

  -- 4. Lock target gift offer row FOR UPDATE to prevent race conditions on max_requests
  SELECT *
  INTO v_offer
  FROM public.gift_offers go
  WHERE go.id = p_gift_offer_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gift offer not found.'
      USING ERRCODE = 'P0002';
  END IF;

  IF NOT v_offer.is_active THEN
    RAISE EXCEPTION 'This gift offer is currently inactive.'
      USING ERRCODE = 'P0001';
  END IF;

  -- 5. Prevent duplicate requests by the same user for the same offer
  IF EXISTS (
    SELECT 1
    FROM public.gift_requests gr
    WHERE gr.gift_offer_id = p_gift_offer_id
      AND gr.user_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'You have already requested this gift offer.'
      USING ERRCODE = '23505';
  END IF;

  -- 6. Enforce max_requests limit atomically while holding the offer row lock
  IF v_offer.max_requests IS NOT NULL THEN
    SELECT count(*)::INTEGER
    INTO v_existing_count
    FROM public.gift_requests gr
    WHERE gr.gift_offer_id = p_gift_offer_id
      AND gr.status <> 'rejected';

    IF v_existing_count >= v_offer.max_requests THEN
      RAISE EXCEPTION 'This gift offer has reached its maximum number of requests.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- 7. Collect allowed keys from offer form_fields definition
  FOR v_field IN
    SELECT elem
    FROM jsonb_array_elements(COALESCE(v_offer.form_fields, '[]'::jsonb)) AS elem
  LOOP
    v_key := trim(COALESCE(v_field ->> 'key', ''));
    IF v_key <> '' THEN
      v_allowed_keys := array_append(v_allowed_keys, v_key);
    END IF;
  END LOOP;

  -- 8. Reject any unexpected keys not defined on the gift offer
  FOR v_submitted_key IN
    SELECT k FROM jsonb_object_keys(p_request_data) AS k
  LOOP
    IF NOT (v_submitted_key = ANY(v_allowed_keys)) THEN
      RAISE EXCEPTION 'Unexpected form field submitted: %', v_submitted_key
        USING ERRCODE = '22023';
    END IF;
  END LOOP;

  -- 9. Validate required fields, data types, email format, and build sanitized JSONB
  FOR v_field IN
    SELECT elem
    FROM jsonb_array_elements(COALESCE(v_offer.form_fields, '[]'::jsonb)) AS elem
  LOOP
    v_key := trim(COALESCE(v_field ->> 'key', ''));
    v_type := lower(trim(COALESCE(v_field ->> 'type', 'text')));
    v_required := COALESCE((v_field ->> 'required')::BOOLEAN, false);

    IF v_key = '' THEN
      CONTINUE;
    END IF;

    IF v_type NOT IN ('email', 'text') THEN
      RAISE EXCEPTION 'Invalid field type configuration for %.', v_key
        USING ERRCODE = '22023';
    END IF;

    v_raw_val := p_request_data -> v_key;

    IF v_raw_val IS NULL OR jsonb_typeof(v_raw_val) = 'null' THEN
      v_str_val := '';
    ELSIF jsonb_typeof(v_raw_val) = 'string' THEN
      v_str_val := trim(p_request_data ->> v_key);
    ELSE
      RAISE EXCEPTION 'Field % must be a text value.', v_key
        USING ERRCODE = '22023';
    END IF;

    IF v_required AND v_str_val = '' THEN
      RAISE EXCEPTION 'Required field is missing: %', v_key
        USING ERRCODE = '22023';
    END IF;

    IF v_str_val <> '' THEN
      IF v_type = 'email' THEN
        v_str_val := lower(v_str_val);
        IF length(v_str_val) > 320
           OR v_str_val !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$' THEN
          RAISE EXCEPTION 'Invalid email format for field: %', v_key
            USING ERRCODE = '22023';
        END IF;
      ELSE
        IF length(v_str_val) > 500 THEN
          RAISE EXCEPTION 'Field % exceeds the maximum length of 500 characters.', v_key
            USING ERRCODE = '22023';
        END IF;
      END IF;

      v_sanitized_data := v_sanitized_data || jsonb_build_object(v_key, v_str_val);
    END IF;
  END LOOP;

  -- 10. Insert gift request always starting in 'pending' status
  INSERT INTO public.gift_requests (
    gift_offer_id,
    user_id,
    account_email,
    gift_name_ar_snapshot,
    gift_name_en_snapshot,
    request_data,
    status
  )
  VALUES (
    v_offer.id,
    v_user_id,
    trim(v_account_email),
    v_offer.name_ar,
    v_offer.name_en,
    v_sanitized_data,
    'pending'
  )
  RETURNING * INTO v_inserted;

  -- Return customer-safe projection (never includes admin_note)
  RETURN QUERY
  SELECT
    v_inserted.id,
    v_inserted.gift_offer_id,
    v_inserted.user_id,
    v_inserted.account_email,
    v_inserted.gift_name_ar_snapshot,
    v_inserted.gift_name_en_snapshot,
    v_inserted.request_data,
    v_inserted.status,
    v_inserted.created_at,
    v_inserted.updated_at,
    v_inserted.processed_at,
    v_inserted.invitation_sent_at,
    v_inserted.activated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_gift_request(UUID, JSONB) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_gift_request(UUID, JSONB) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_gift_request(UUID, JSONB) TO authenticated;

-- ============================================================================
-- 6. Admin-Only RPC: public.get_admin_gift_request_notes()
-- ============================================================================
-- Mirrors get_admin_order_notes() so customers can never read internal admin_note
-- even through direct table queries.
CREATE OR REPLACE FUNCTION public.get_admin_gift_request_notes()
RETURNS TABLE (
  request_id UUID,
  admin_note TEXT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: administrator privileges required.'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT gr.id AS request_id, gr.admin_note
  FROM public.gift_requests gr;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_gift_request_notes() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_gift_request_notes() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_gift_request_notes() TO authenticated;
