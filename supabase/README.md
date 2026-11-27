# CODEBREAK LAB — Supabase Setup Guide

## 1. Create a Supabase Project
1. Go to [https://supabase.com](https://supabase.com) and create a new project.
2. Open **Project Settings → API** and copy:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)
   > Never put the `service_role` key in `.env` or frontend code.

## 2. Configure Environment Variables
Edit `.env.local` in the project root (already pre-filled with your Project URL for `wesgptvdxknrbcjbkeyi`):
```env
VITE_SUPABASE_URL=https://wesgptvdxknrbcjbkeyi.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>
```
Restart the Vite dev server (`npm run dev`) after updating `.env.local`.

## 3. Run the SQL Migration
1. In your Supabase Dashboard, open **SQL Editor → New Query**.
2. Paste the contents of [`supabase/migrations/001_init_auth_credits_creations.sql`](./migrations/001_init_auth_credits_creations.sql).
3. Click **Run**.

This creates:
- `public.profiles` (user name, email, plan, protected `monthly_pdf_limit = 30`)
- `public.monthly_pdf_usage` (1 record per user per `YYYY-MM` month, RLS read-only)
- `public.pdf_export_logs` (idempotent export audit log, RLS read-only)
- `public.saved_creations` (user-scoped saved puzzles with full RLS)
- `public.user_settings` (user-scoped preferences with full RLS)
- `get_or_init_monthly_usage()` & `consume_pdf_export_credit(...)` atomic `SECURITY DEFINER` RPC functions

## 4. Configure Supabase Auth Settings
In **Authentication → Providers → Email**:
- Ensure **Enable Email provider** is ON.
- Ensure **Confirm email** is ON (required so unverified users cannot export PDFs).

In **Authentication → URL Configuration**:
- Set **Site URL** to your app URL (e.g. `http://localhost:5173` for local dev).
- Add `http://localhost:5173/**` (and your production URL) to **Redirect URLs** so email verification and password reset links redirect back cleanly.
