-- ============================================================================
-- BuraqFlow — Supabase Auth Hook: Before User Created (Canonical Gmail Only)
-- ============================================================================
-- Purpose:
--   Server-side protection for Supabase Auth user creation.
--   Blocks direct API signups that bypass the frontend and enforces:
--     1. Email must be lowercase and trimmed.
--     2. Domain must be strictly `@gmail.com` (rejects Outlook, Yahoo, etc.).
--     3. Local part must already be canonical (`^[a-z0-9]{1,64}@gmail\.com$`,
--        no dots `.` and no `+` aliases).
--     4. Rejects duplicate signups targeting the same Gmail inbox, even if an
--        existing account in `auth.users` was created before normalization.
--
-- Safety guarantees:
--   - Does NOT modify products, orders, customer_profiles, admin_users, or RLS.
--   - Does NOT delete or alter any existing user accounts.
--   - Does NOT affect existing admin sign-in or admin permissions.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.buraqflow_before_user_created(event jsonb)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SET search_path = public, pg_catalog
AS $$
DECLARE
  v_raw_email text;
  v_email text;
  v_duplicate_exists boolean;
BEGIN
  v_raw_email := event -> 'user' ->> 'email';

  -- 1. Reject missing or blank email
  IF v_raw_email IS NULL OR length(trim(v_raw_email)) = 0 THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'A valid canonical @gmail.com email address is required.'
      )
    );
  END IF;

  -- 2. Reject leading/trailing whitespace or uppercase characters
  IF v_raw_email <> lower(trim(v_raw_email)) THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Email must be normalized to lowercase canonical @gmail.com format.'
      )
    );
  END IF;

  v_email := v_raw_email;

  -- 3. Reject non-@gmail.com domains (Outlook, Yahoo, etc.) or malformed @ count
  IF split_part(v_email, '@', 2) <> 'gmail.com' OR v_email LIKE '%@%@%' THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Only @gmail.com email addresses are allowed for registration.'
      )
    );
  END IF;

  -- 4. Enforce canonical Gmail format (no dots '.', no '+alias', no spaces)
  IF v_email !~ '^[a-z0-9]{1,64}@gmail\.com$' THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 400,
        'message', 'Email must use canonical Gmail format without dots or + aliases.'
      )
    );
  END IF;

  -- 5. Block duplicate accounts for the same Gmail inbox (read-only check on auth.users)
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    WHERE u.deleted_at IS NULL
      AND u.email IS NOT NULL
      AND lower(split_part(trim(u.email), '@', 2)) = 'gmail.com'
      AND (
        replace(
          split_part(
            lower(split_part(trim(u.email), '@', 1)),
            '+',
            1
          ),
          '.',
          ''
        ) || '@gmail.com'
      ) = v_email
  )
  INTO v_duplicate_exists;

  IF v_duplicate_exists THEN
    RETURN jsonb_build_object(
      'error', jsonb_build_object(
        'http_code', 409,
        'message', 'An account for this Gmail inbox already exists.'
      )
    );
  END IF;

  -- Allow user creation
  RETURN '{}'::jsonb;
END;
$$;

-- Restrict execution strictly to Supabase Auth internal admin role
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.buraqflow_before_user_created(jsonb) TO supabase_auth_admin;
REVOKE EXECUTE ON FUNCTION public.buraqflow_before_user_created(jsonb) FROM authenticated, anon, public;
