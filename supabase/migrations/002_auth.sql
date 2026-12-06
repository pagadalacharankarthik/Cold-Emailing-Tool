-- Migration 002: Real Supabase Auth users + strict user-scoped RLS
-- Run this in the Supabase SQL Editor.

-- 1. Update profiles to reference auth.users(id)
alter table public.profiles
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.profiles
  alter column session_id drop not null;

alter table public.profiles
  add column if not exists created_at timestamptz not null default now();

alter table public.profiles
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_user_id_unique'
  ) then
    alter table public.profiles
      add constraint profiles_user_id_unique unique (user_id);
  end if;
end $$;

create index if not exists idx_profiles_user_id on public.profiles (user_id);

-- 2. Update outreach to reference auth.users(id)
alter table public.outreach
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.outreach
  alter column session_id drop not null;

alter table public.outreach
  add column if not exists created_at timestamptz not null default now();

alter table public.outreach
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'outreach_user_founder_unique'
  ) then
    alter table public.outreach
      add constraint outreach_user_founder_unique unique (user_id, founder_id);
  end if;
end $$;

create index if not exists idx_outreach_user_id on public.outreach (user_id);
create index if not exists idx_outreach_user_status on public.outreach (user_id, status);

-- 3. Ensure updated_at trigger exists on profiles and outreach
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

-- 4. Row-Level Security (RLS)
alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.profiles enable row level security;
alter table public.outreach enable row level security;

-- startups & founders: SELECT for authenticated users only (no anon access)
drop policy if exists "Public read access for startups" on public.startups;
drop policy if exists "Authenticated read access for startups" on public.startups;
create policy "Authenticated read access for startups"
  on public.startups
  for select
  to authenticated
  using (true);

drop policy if exists "Public read access for founders" on public.founders;
drop policy if exists "Authenticated read access for founders" on public.founders;
create policy "Authenticated read access for founders"
  on public.founders
  for select
  to authenticated
  using (true);

revoke all on table public.startups from anon;
revoke all on table public.founders from anon;

-- profiles: authenticated users can select, insert, update only their own row
revoke all on table public.profiles from anon;
grant select, insert, update on table public.profiles to authenticated;

drop policy if exists "Users can select own profile" on public.profiles;
create policy "Users can select own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- outreach: authenticated users can select, insert, update, delete only their own rows
revoke all on table public.outreach from anon;
grant select, insert, update, delete on table public.outreach to authenticated;

drop policy if exists "Users can select own outreach" on public.outreach;
create policy "Users can select own outreach"
  on public.outreach
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own outreach" on public.outreach;
create policy "Users can insert own outreach"
  on public.outreach
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own outreach" on public.outreach;
create policy "Users can update own outreach"
  on public.outreach
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own outreach" on public.outreach;
create policy "Users can delete own outreach"
  on public.outreach
  for delete
  to authenticated
  using (auth.uid() = user_id);
