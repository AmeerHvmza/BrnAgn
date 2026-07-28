-- BrnAgn — 21-Day — initial schema + RLS
-- Run this in the Supabase SQL editor (or via `supabase db push`) on your project.
-- Tables and Row Level Security ship together in this same file, never separately:
-- the client uses the anon/publishable key directly, so every table needs RLS
-- enabled with explicit policies or any authenticated user can read/write
-- everyone else's rows through the API.

create extension if not exists pgcrypto;

-- ============================================================================
-- Tables
-- ============================================================================

create table if not exists users (
  id                  uuid primary key, -- same id as auth.users(id); no separate FK since auth schema isn't exposed to migrations here
  email               text unique not null,
  display_name        text,
  community_handle    text unique not null,
  timezone            text not null,
  program_start_date  date,
  created_at          timestamptz default now()
);

create table if not exists profile_answers (
  user_id            uuid primary key references users(id) on delete cascade,
  sleep_level        text check (sleep_level in ('low','medium','high')),
  water_level        text check (water_level in ('low','medium','high')),
  exercise_level     text check (exercise_level in ('low','medium','high')),
  screen_time_level  text check (screen_time_level in ('low','medium','high')),
  mind_level         text check (mind_level in ('low','medium','high')),
  shower_level       text check (shower_level in ('low','medium','high')),
  goal_text          text check (char_length(goal_text) <= 200),
  created_at         timestamptz default now()
);

create table if not exists task_pool (
  id              uuid primary key default gen_random_uuid(),
  category        text check (category in ('sleep','water','exercise','screen_time','mind','shower')) not null,
  description     text not null,
  difficulty_tier text check (difficulty_tier in ('easy','medium','hard')) not null,
  xp_value        int not null
);

create table if not exists program_days (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  day_number  int not null check (day_number between 1 and 21),
  tasks       jsonb not null,
  day_status  text check (day_status in ('upcoming','active','complete','missed')) default 'upcoming',
  unique (user_id, day_number)
);

create table if not exists progress (
  user_id             uuid primary key references users(id) on delete cascade,
  current_streak      int default 0,
  best_streak         int default 0,
  total_xp            int default 0 check (total_xp >= 0),
  level               int default 1,
  difficulty_mode     text check (difficulty_mode in ('easy','hard')) default 'easy',
  -- Implementation addition beyond the literal spec schema: last day_number the
  -- client-side rollover loop fully resolved through. The rollover algorithm is
  -- self-idempotent from day_status alone, so this is diagnostic metadata, not
  -- a correctness dependency.
  last_rollover_date  date,
  updated_at          timestamptz default now()
);

create table if not exists messages (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references users(id) on delete cascade,
  community_handle  text not null,
  content           text not null check (char_length(content) <= 500),
  created_at        timestamptz default now(),
  reported          boolean default false
);

-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table users enable row level security;
alter table profile_answers enable row level security;
alter table task_pool enable row level security;
alter table program_days enable row level security;
alter table progress enable row level security;
alter table messages enable row level security;

-- users: a user may only see/create/edit their own row. The INSERT policy is
-- required -- without it, the very first write at sign-up is silently blocked
-- and onboarding breaks before it starts.
create policy "users_select_own" on users
  for select using (id = auth.uid());
create policy "users_insert_own" on users
  for insert with check (id = auth.uid());
create policy "users_update_own" on users
  for update using (id = auth.uid()) with check (id = auth.uid());

-- profile_answers / program_days / progress: scoped to user_id = auth.uid().
-- No delete policy anywhere here -- nothing deletes these rows in MVP.
create policy "profile_answers_select_own" on profile_answers
  for select using (user_id = auth.uid());
create policy "profile_answers_insert_own" on profile_answers
  for insert with check (user_id = auth.uid());
create policy "profile_answers_update_own" on profile_answers
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "program_days_select_own" on program_days
  for select using (user_id = auth.uid());
create policy "program_days_insert_own" on program_days
  for insert with check (user_id = auth.uid());
create policy "program_days_update_own" on program_days
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "progress_select_own" on progress
  for select using (user_id = auth.uid());
create policy "progress_insert_own" on progress
  for insert with check (user_id = auth.uid());
create policy "progress_update_own" on progress
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- task_pool: static read-only reference content. No client insert/update/delete
-- policy is defined, so writes are only possible via the SQL editor / service
-- role (see supabase/seed_task_pool.sql).
create policy "task_pool_select_all" on task_pool
  for select using (true);

-- messages (Phase 2 feature; schema + RLS ship now so the table is never open).
-- Global feed: everyone can read, a user can only insert as themselves.
-- Deliberately NO client-side update/delete policy: Postgres RLS filters rows,
-- not columns, so there is no such thing as an "update policy scoped to the
-- reported column". The committed Phase 2 approach is a
-- `report_message(message_id uuid)` SECURITY DEFINER function that does
-- nothing but flip reported = true -- added in the Phase 2 migration, not here.
create policy "messages_select_all" on messages
  for select using (true);
create policy "messages_insert_own" on messages
  for insert with check (user_id = auth.uid());
