-- BrnAgn — 21-Day — Final phase: community channel moderation RPC + Realtime.
-- Committed approach from the Phase 1 plan review: Postgres RLS filters rows,
-- not columns, so there is no "update policy scoped to the reported column".
-- Instead, `report_message` is a SECURITY DEFINER function that does nothing
-- but flip `reported = true` on one row, callable by any authenticated user,
-- with no broader UPDATE grant on the table itself.

create or replace function report_message(message_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update messages set reported = true where id = message_id;
$$;

revoke all on function report_message(uuid) from public;
grant execute on function report_message(uuid) to authenticated;

-- Realtime (spec 3.9): clients subscribe to postgres_changes INSERT events on
-- messages for the live global feed. Wrapped in a DO block since
-- `alter publication ... add table` errors if the table is already a member
-- (e.g. re-running this migration, or if it was added via the dashboard).
do $$
begin
  alter publication supabase_realtime add table messages;
exception
  when duplicate_object then
    null;
end $$;
