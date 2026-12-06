-- Cold-Emailing Tool for Indian Startups — Supabase PostgreSQL Schema
-- Paste and run this entire script in the Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. Startups table
create table if not exists public.startups (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  domain text not null,
  sector text not null default '',
  stage text not null default '',
  city text not null default '',
  description text not null default '',
  website text not null default '',
  why_work_here text not null default '',
  source_url text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_startups_city on public.startups (city);
create index if not exists idx_startups_sector on public.startups (sector);

-- 2. Founders table
create table if not exists public.founders (
  id uuid primary key default gen_random_uuid(),
  startup_id uuid not null references public.startups(id) on delete cascade,
  name text not null,
  role text not null default '',
  education text not null default '',
  past_companies text[] not null default '{}',
  interests text[] not null default '{}',
  public_profile_url text not null default '',
  email_guess text not null default '',
  email_status text not null default 'unverified'
    check (email_status in ('unverified', 'pattern_only', 'mx_valid', 'verified', 'risky', 'unknown')),
  source_url text not null,
  created_at timestamptz not null default now(),
  unique (startup_id, name)
);

create index if not exists idx_founders_startup_id on public.founders (startup_id);

-- 3. Profiles table (session-scoped; server routes only)
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  session_id text not null unique,
  name text not null default '',
  education text[] not null default '{}',
  companies text[] not null default '{}',
  skills text[] not null default '{}',
  interests text[] not null default '{}',
  city text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_session_id on public.profiles (session_id);

-- 4. Outreach table (session-scoped; server routes only)
create table if not exists public.outreach (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  founder_id uuid not null references public.founders(id) on delete cascade,
  subject text not null default '',
  body text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'replied', 'no_reply', 'meeting')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (session_id, founder_id)
);

create index if not exists idx_outreach_session_id on public.outreach (session_id);
create index if not exists idx_outreach_founder_id on public.outreach (founder_id);
create index if not exists idx_outreach_session_status on public.outreach (session_id, status);

-- Automatic updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

drop trigger if exists trg_outreach_updated_at on public.outreach;
create trigger trg_outreach_updated_at
  before update on public.outreach
  for each row
  execute function public.set_updated_at();

-- Row-Level Security (RLS)
alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.profiles enable row level security;
alter table public.outreach enable row level security;

-- startups & founders: publicly readable (SELECT only), no public writes
drop policy if exists "Public read access for startups" on public.startups;
create policy "Public read access for startups"
  on public.startups
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Public read access for founders" on public.founders;
create policy "Public read access for founders"
  on public.founders
  for select
  to anon, authenticated
  using (true);

-- profiles & outreach: inaccessible directly to anon/authenticated clients.
-- Server routes use SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS) and scope queries by session_id.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.outreach from anon, authenticated;
