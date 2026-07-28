-- BrnAgn — Coach Feature: Groq-powered Mentor chat (Kael).
-- Same ownership pattern as every other user-owned table in this project:
-- select/insert scoped to user_id = auth.uid(), no update/delete policy
-- (a conversation transcript is never edited after the fact).

create table if not exists coach_messages (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users(id) on delete cascade,
  role        text not null check (role in ('user','assistant')),
  content     text not null,
  created_at  timestamptz default now()
);

-- Rate-limit choice (spec 1): a count query against coach_messages filtered to
-- "today" rather than a separate counter table. A counter table needs a daily
-- reset job (or per-day rows keyed by date, which is really the same table
-- shape with extra steps) to stay correct; a straight count query is stateless,
-- can't drift, and coach message volume per user is capped at 30/day by design,
-- so a full scan is actually an index-scan over a tiny slice of rows even after
-- months of use. This index makes that query cheap indefinitely.
create index if not exists coach_messages_user_created_idx on coach_messages (user_id, created_at);

alter table coach_messages enable row level security;

create policy "coach_messages_select_own" on coach_messages
  for select using (user_id = auth.uid());
create policy "coach_messages_insert_own" on coach_messages
  for insert with check (user_id = auth.uid());
