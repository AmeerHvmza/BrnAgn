-- BrnAgn — 21-Day — Phase 4: per-user notification time preferences (spec 3.8 / 4.7).
-- Only adds columns to the existing `users` table. No new RLS policies are
-- needed: RLS filters rows, not columns, and the existing users_select_own /
-- users_update_own policies (scoped to id = auth.uid()) already cover these
-- new columns for the row's owner.

alter table users
  add column if not exists morning_notify_time text not null default '09:00',
  add column if not exists evening_notify_time text not null default '20:00';
