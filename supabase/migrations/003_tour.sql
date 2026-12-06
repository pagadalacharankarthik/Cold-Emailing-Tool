-- Migration 003: Product tour state on profiles
alter table public.profiles
  add column if not exists tour_completed boolean not null default false;

alter table public.profiles
  add column if not exists tour_step integer not null default 0;
