-- ============================================================================
-- CODEBREAK LAB — Supabase Schema, RLS Policies & Atomic Credit Functions
-- Migration: 001_init_auth_credits_creations.sql
-- ============================================================================

-- Enable pgcrypto for gen_random_uuid() if not already enabled
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Profiles Table (linked 1:1 to auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  plan text not null default 'starter',
  monthly_pdf_limit integer not null default 30 check (monthly_pdf_limit > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Prevent users from modifying their own plan, monthly_pdf_limit, or email directly
create or replace function public.protect_profile_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('role', true) <> 'service_role' then
    new.plan := old.plan;
    new.monthly_pdf_limit := old.monthly_pdf_limit;
    new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_sensitive_columns on public.profiles;
create trigger trg_protect_profile_sensitive_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_sensitive_columns();

-- Automatically create profile on new auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, plan, monthly_pdf_limit)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    'starter',
    30
  )
  on conflict (id) do update
    set email = excluded.email,
        updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. Monthly PDF Usage Table (1 record per user per calendar month)
--    No direct INSERT/UPDATE/DELETE for authenticated users — RPC only!
-- ----------------------------------------------------------------------------
create table if not exists public.monthly_pdf_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null check (month_key ~ '^\d{4}-\d{2}$'),
  used_count integer not null default 0 check (used_count >= 0),
  monthly_limit integer not null default 30 check (monthly_limit > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month_key)
);

create index if not exists idx_monthly_pdf_usage_user_month
  on public.monthly_pdf_usage (user_id, month_key);

alter table public.monthly_pdf_usage enable row level security;

drop policy if exists "Users can view own monthly usage" on public.monthly_pdf_usage;
create policy "Users can view own monthly usage"
  on public.monthly_pdf_usage for select
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. PDF Export Audit Logs (idempotent per request_id)
--    No direct INSERT/UPDATE/DELETE for authenticated users — RPC only!
-- ----------------------------------------------------------------------------
create table if not exists public.pdf_export_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  month_key text not null,
  puzzle_id text not null,
  title text not null,
  mission_code text not null,
  engine text not null,
  export_type text not null check (export_type in ('worksheet', 'answer_key')),
  paper_size text not null check (paper_size in ('letter', 'a4')),
  request_id uuid not null,
  created_at timestamptz not null default now(),
  unique (user_id, request_id)
);

create index if not exists idx_pdf_export_logs_user_created
  on public.pdf_export_logs (user_id, created_at desc);

alter table public.pdf_export_logs enable row level security;

drop policy if exists "Users can view own export logs" on public.pdf_export_logs;
create policy "Users can view own export logs"
  on public.pdf_export_logs for select
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Saved Creations Table (user-scoped puzzles)
-- ----------------------------------------------------------------------------
create table if not exists public.saved_creations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  puzzle_id text not null,
  title text not null,
  mission_code text not null,
  engine text not null,
  difficulty text not null,
  paper_size text not null check (paper_size in ('letter', 'a4')),
  puzzle_data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, puzzle_id)
);

create index if not exists idx_saved_creations_user_updated
  on public.saved_creations (user_id, updated_at desc);

alter table public.saved_creations enable row level security;

drop policy if exists "Users can view own creations" on public.saved_creations;
create policy "Users can view own creations"
  on public.saved_creations for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own creations" on public.saved_creations;
create policy "Users can insert own creations"
  on public.saved_creations for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own creations" on public.saved_creations;
create policy "Users can update own creations"
  on public.saved_creations for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own creations" on public.saved_creations;
create policy "Users can delete own creations"
  on public.saved_creations for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 5. User Settings Table
-- ----------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  default_paper_size text not null default 'letter' check (default_paper_size in ('letter', 'a4')),
  default_difficulty text not null default 'EASY' check (default_difficulty in ('EASY', 'MEDIUM', 'HARD')),
  organization_name text not null default '',
  include_mission_header boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.user_settings enable row level security;

drop policy if exists "Users can view own settings" on public.user_settings;
create policy "Users can view own settings"
  on public.user_settings for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own settings" on public.user_settings;
create policy "Users can insert own settings"
  on public.user_settings for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own settings" on public.user_settings;
create policy "Users can update own settings"
  on public.user_settings for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 6. Atomic Server-Side RPC: Get or Initialize Current Month Usage
-- ----------------------------------------------------------------------------
create or replace function public.get_or_init_monthly_usage()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_month_key text := to_char(timezone('UTC', now()), 'YYYY-MM');
  v_confirmed_at timestamptz;
  v_limit integer := 30;
  v_used integer := 0;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'success', false,
      'error', 'UNAUTHENTICATED'
    );
  end if;

  select email_confirmed_at into v_confirmed_at
  from auth.users
  where id = v_user_id;

  select coalesce(monthly_pdf_limit, 30) into v_limit
  from public.profiles
  where id = v_user_id;

  v_limit := coalesce(v_limit, 30);

  insert into public.monthly_pdf_usage (user_id, month_key, used_count, monthly_limit)
  values (v_user_id, v_month_key, 0, v_limit)
  on conflict (user_id, month_key) do nothing;

  select used_count, monthly_limit
  into v_used, v_limit
  from public.monthly_pdf_usage
  where user_id = v_user_id and month_key = v_month_key;

  return jsonb_build_object(
    'success', true,
    'month_key', v_month_key,
    'used_count', v_used,
    'monthly_limit', v_limit,
    'remaining', greatest(0, v_limit - v_used),
    'email_verified', (v_confirmed_at is not null)
  );
end;
$$;

revoke all on function public.get_or_init_monthly_usage() from public, anon;
grant execute on function public.get_or_init_monthly_usage() to authenticated;

-- ----------------------------------------------------------------------------
-- 7. Atomic Server-Side RPC: Consume 1 PDF Export Credit
--    Enforces:
--      - Authenticated user (auth.uid())
--      - Verified email (auth.users.email_confirmed_at IS NOT NULL)
--      - Idempotency via request_id (prevents duplicate/concurrent charges)
--      - Row-level lock (FOR UPDATE) so 31st export is strictly rejected
--      - Automatic calendar-month rollover via server UTC YYYY-MM
-- ----------------------------------------------------------------------------
create or replace function public.consume_pdf_export_credit(
  p_request_id uuid,
  p_puzzle_id text,
  p_title text,
  p_mission_code text,
  p_engine text,
  p_export_type text,
  p_paper_size text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user_id uuid := auth.uid();
  v_month_key text := to_char(timezone('UTC', now()), 'YYYY-MM');
  v_confirmed_at timestamptz;
  v_limit integer := 30;
  v_used integer := 0;
  v_existing_log_id uuid;
  v_new_log_id uuid;
begin
  if v_user_id is null then
    return jsonb_build_object(
      'success', false,
      'error', 'UNAUTHENTICATED',
      'message', 'You must be signed in to export PDFs.'
    );
  end if;

  if p_export_type not in ('worksheet', 'answer_key') then
    return jsonb_build_object(
      'success', false,
      'error', 'INVALID_EXPORT_TYPE',
      'message', 'Invalid PDF export type.'
    );
  end if;

  if p_paper_size not in ('letter', 'a4') then
    return jsonb_build_object(
      'success', false,
      'error', 'INVALID_PAPER_SIZE',
      'message', 'Invalid paper size.'
    );
  end if;

  select email_confirmed_at into v_confirmed_at
  from auth.users
  where id = v_user_id;

  if v_confirmed_at is null then
    return jsonb_build_object(
      'success', false,
      'error', 'EMAIL_NOT_VERIFIED',
      'message', 'Please verify your email address before exporting PDFs.'
    );
  end if;

  select coalesce(monthly_pdf_limit, 30) into v_limit
  from public.profiles
  where id = v_user_id;
  v_limit := coalesce(v_limit, 30);

  -- Ensure current month row exists
  insert into public.monthly_pdf_usage (user_id, month_key, used_count, monthly_limit)
  values (v_user_id, v_month_key, 0, v_limit)
  on conflict (user_id, month_key) do nothing;

  -- Lock the monthly usage row for atomic check-and-increment
  select used_count, monthly_limit
  into v_used, v_limit
  from public.monthly_pdf_usage
  where user_id = v_user_id and month_key = v_month_key
  for update;

  -- Idempotency check: if this request_id was already processed, return without charging again
  select id into v_existing_log_id
  from public.pdf_export_logs
  where user_id = v_user_id and request_id = p_request_id;

  if v_existing_log_id is not null then
    return jsonb_build_object(
      'success', true,
      'duplicate', true,
      'log_id', v_existing_log_id,
      'month_key', v_month_key,
      'used_count', v_used,
      'monthly_limit', v_limit,
      'remaining', greatest(0, v_limit - v_used)
    );
  end if;

  -- Enforce monthly limit
  if v_used >= v_limit then
    return jsonb_build_object(
      'success', false,
      'error', 'MONTHLY_LIMIT_REACHED',
      'message', 'Monthly Starter Edition limit reached.',
      'month_key', v_month_key,
      'used_count', v_used,
      'monthly_limit', v_limit,
      'remaining', 0
    );
  end if;

  -- Deduct 1 credit
  update public.monthly_pdf_usage
  set used_count = v_used + 1,
      updated_at = now()
  where user_id = v_user_id and month_key = v_month_key;

  insert into public.pdf_export_logs (
    user_id, month_key, puzzle_id, title, mission_code, engine, export_type, paper_size, request_id
  ) values (
    v_user_id, v_month_key, p_puzzle_id, p_title, p_mission_code, p_engine, p_export_type, p_paper_size, p_request_id
  )
  returning id into v_new_log_id;

  return jsonb_build_object(
    'success', true,
    'duplicate', false,
    'log_id', v_new_log_id,
    'month_key', v_month_key,
    'used_count', v_used + 1,
    'monthly_limit', v_limit,
    'remaining', greatest(0, v_limit - (v_used + 1))
  );
end;
$$;

revoke all on function public.consume_pdf_export_credit(uuid, text, text, text, text, text, text) from public, anon;
grant execute on function public.consume_pdf_export_credit(uuid, text, text, text, text, text, text) to authenticated;
