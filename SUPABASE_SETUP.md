# BuraqFlow — Supabase Setup & Migration Guide

Follow these steps to connect BuraqFlow to your live Supabase project (PostgreSQL, Auth, Row Level Security, and Storage).

---

## 1. Environment Variables

Create a `.env.local` file in the project root (never commit `.env.local` to Git) or configure these variables in your hosting environment:

```env
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
VITE_SUPABASE_ANON_KEY="YOUR_SUPABASE_PUBLIC_ANON_KEY"
VITE_TELEGRAM_HANDLE="BURAQFLOW"
```

**Security Rule:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in any `VITE_*` variable or client-side file.

---

## 2. Execute SQL Migrations (In Exact Order)

Open your **Supabase Dashboard → SQL Editor** and execute each migration file in order:

1. `supabase/migrations/001_initial_schema.sql`
   - Creates `profiles`, `categories`, `products`, `product_images`, `customers`, `orders`, `order_items`, and `store_settings`.
   - Creates `public.is_admin()` helper, `guard_profile_role_change` anti-escalation trigger, `on_auth_user_created` profile trigger, and table-level Row Level Security (RLS) policies.
2. `supabase/migrations/002_seed_initial_data.sql`
   - Seeds the default `store_settings` row, the 5 core categories, and initial starter products.
3. `supabase/migrations/003_phase2_schema_updates.sql`
   - Adds `categories.image_url`, `products.image_path`, `store_settings.default_language`, and performance indexes for pagination, sorting, and slug lookups.
4. `supabase/migrations/004_storage_product_images.sql`
   - Provisions the `product-images` Storage bucket (public read, 5 MB limit, JPEG/PNG/WebP/AVIF allowed) and enforces admin-only upload, replace, and delete RLS policies on `storage.objects`.

---

## 3. Provision Your Administrator Account

Public admin registration is intentionally disabled. To create your admin account:

1. Go to **Supabase Dashboard → Authentication → Users → Add user** and create your admin email + password.
2. (Recommended) Under **Authentication → Providers → Email**, disable public signups until customer accounts are introduced in a future phase.
3. Run the following SQL in the **SQL Editor** to promote your account to `admin`:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin@example.com';
```

4. Verify your role:

```sql
SELECT id, email, role FROM public.profiles WHERE role = 'admin';
```

---

## 4. Row Level Security Summary

| Resource | Public (`anon` / `customer`) | Authenticated Admin (`public.is_admin()`) |
| :--- | :--- | :--- |
| `categories` | `SELECT` where `is_active = true` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `products` | `SELECT` where `is_active = true` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` |
| `product_images` | `SELECT` for active products | Full CRUD |
| `store_settings` | `SELECT` | `SELECT`, `INSERT`, `UPDATE` |
| `storage.objects` (`product-images`) | `SELECT` (public read) | `INSERT`, `UPDATE`, `DELETE` |
| `profiles` | `SELECT` / `UPDATE` own row (role locked by trigger) | `SELECT`, `UPDATE` all |
| `orders`, `order_items`, `customers` | Own linked records only (future phase) | Full CRUD |

---

## 5. Verification Checklist

After running migrations and setting `.env.local`:

1. Restart the dev server (`npm run dev`).
2. Visit `/` and `/products` — verify the local preview banner disappears and products load from Supabase.
3. Open `/admin`, sign in with your provisioned admin account, and click **Test Live Connection** on the Overview tab.
4. Test uploading a product image, creating/editing a product, and creating/reordering a category.
5. Verify that signing in with a non-admin account (or making an unauthenticated write request) is blocked by Supabase RLS.
