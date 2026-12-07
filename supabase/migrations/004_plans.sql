-- Migration 004: Plan waitlist table and strict per-user RLS policies
create table if not exists public.plan_waitlist (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null check (plan in ('pro', 'startup')),
  created_at timestamptz not null default now(),
  unique (user_id, plan)
);

alter table public.plan_waitlist enable row level security;

drop policy if exists "plan_waitlist_select_own" on public.plan_waitlist;
create policy "plan_waitlist_select_own"
  on public.plan_waitlist
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "plan_waitlist_insert_own" on public.plan_waitlist;
create policy "plan_waitlist_insert_own"
  on public.plan_waitlist
  for insert
  to authenticated
  with check (auth.uid() = user_id);
