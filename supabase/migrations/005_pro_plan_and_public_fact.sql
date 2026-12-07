-- Migration 005: Pro plan flag on profiles, optional public_fact on founders, short_summary on startups
alter table public.profiles
  add column if not exists plan text not null default 'free' check (plan in ('free', 'pro'));

alter table public.founders
  add column if not exists public_fact text,
  add column if not exists public_fact_source_url text;

alter table public.startups
  add column if not exists short_summary text;
