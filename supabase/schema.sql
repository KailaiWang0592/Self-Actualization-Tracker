-- Run this in the Supabase SQL Editor (Dashboard → SQL Editor) to create the plog table.
-- One row per day; date is the primary key. Add user_id later if you enable auth.

create table if not exists public.plog_entries (
  date text primary key,
  deep real not null default 0,
  shallow real not null default 0,
  mundane real not null default 0,
  gym text not null default 'none' check (gym in ('none', 'low', 'high')),
  sleep smallint not null default 3 check (sleep >= 1 and sleep <= 5),
  diet smallint not null default 3 check (diet >= 1 and diet <= 5),
  social smallint not null default 0 check (social >= 0 and social <= 3),
  event text not null default 'none' check (event in ('none', 'low', 'high')),
  negatives real not null default 0,
  reading_minutes smallint not null default 0 check (reading_minutes >= 0 and reading_minutes <= 5),
  notes text not null default ''
);

-- Allow anonymous read/write for now (restrict with RLS when you add auth)
alter table public.plog_entries enable row level security;

create policy "Allow all for plog_entries"
  on public.plog_entries
  for all
  using (true)
  with check (true);
