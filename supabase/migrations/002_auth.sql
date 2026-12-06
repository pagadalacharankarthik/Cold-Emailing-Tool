-- Migration 002: Real Supabase Auth users, new workflow tables, and strict user-scoped RLS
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

-- 2. Update outreach to reference auth.users(id), notes, and status check
alter table public.outreach
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.outreach
  alter column session_id drop not null;

alter table public.outreach
  add column if not exists notes text not null default '';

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

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'outreach_status_check'
  ) then
    alter table public.outreach
      add constraint outreach_status_check
      check (status in ('draft', 'sent', 'replied', 'no_reply', 'meeting'));
  end if;
end $$;

create index if not exists idx_outreach_user_id on public.outreach (user_id);
create index if not exists idx_outreach_user_status on public.outreach (user_id, status);

-- 3. Create status_history table for outreach timeline
create table if not exists public.status_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outreach_id uuid not null references public.outreach(id) on delete cascade,
  from_status text,
  to_status text not null check (to_status in ('draft', 'sent', 'replied', 'no_reply', 'meeting')),
  changed_at timestamptz not null default now()
);

create index if not exists idx_status_history_user_id on public.status_history (user_id);
create index if not exists idx_status_history_outreach_id on public.status_history (outreach_id, changed_at);

-- 4. Create shortlist table (user_id, founder_id)
create table if not exists public.shortlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  founder_id uuid not null references public.founders(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint shortlist_user_founder_unique unique (user_id, founder_id)
);

create index if not exists idx_shortlist_user_id on public.shortlist (user_id);

-- 5. Create email_send_log table for rate limiting test sends
create table if not exists public.email_send_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sent_at timestamptz not null default now()
);

create index if not exists idx_email_send_log_user_sent_at on public.email_send_log (user_id, sent_at desc);

-- 6. Ensure updated_at trigger exists on profiles and outreach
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

-- 7. Row-Level Security (RLS)
alter table public.startups enable row level security;
alter table public.founders enable row level security;
alter table public.profiles enable row level security;
alter table public.outreach enable row level security;
alter table public.status_history enable row level security;
alter table public.shortlist enable row level security;
alter table public.email_send_log enable row level security;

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

-- status_history: authenticated users can select and insert only their own rows
revoke all on table public.status_history from anon;
grant select, insert on table public.status_history to authenticated;

drop policy if exists "Users can select own status_history" on public.status_history;
create policy "Users can select own status_history"
  on public.status_history
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own status_history" on public.status_history;
create policy "Users can insert own status_history"
  on public.status_history
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- shortlist: authenticated users can select, insert, delete only their own rows
revoke all on table public.shortlist from anon;
grant select, insert, delete on table public.shortlist to authenticated;

drop policy if exists "Users can select own shortlist" on public.shortlist;
create policy "Users can select own shortlist"
  on public.shortlist
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own shortlist" on public.shortlist;
create policy "Users can insert own shortlist"
  on public.shortlist
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own shortlist" on public.shortlist;
create policy "Users can delete own shortlist"
  on public.shortlist
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- email_send_log: authenticated users can select and insert only their own rows
revoke all on table public.email_send_log from anon;
grant select, insert on table public.email_send_log to authenticated;

drop policy if exists "Users can select own email_send_log" on public.email_send_log;
create policy "Users can select own email_send_log"
  on public.email_send_log
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own email_send_log" on public.email_send_log;
create policy "Users can insert own email_send_log"
  on public.email_send_log
  for insert
  to authenticated
  with check (auth.uid() = user_id);
