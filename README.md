# BrnAgn — 21-Day Edition

React Native + Expo app for a 21-day habit-reset program: onboarding, a generated 21-day plan, a daily checklist with streaks/XP/levels, program editing, a stats screen, local reminder notifications, a global community channel, and a Groq-powered AI mentor chat.

All five build phases are complete: (1) core loop -- scaffold, design system, data layer + RLS, auth, onboarding, program generator, preview, daily checklist with midnight-rollover; (2) program editor; (3) stats screen; (4) notifications; (5) community channel + Realtime. See `.cursor/plans/` for the full phased plan and rationale.

An additive **Coach feature** (Mentor chat with "Kael the Wise") was built on top of the five phases -- see the dedicated section below.

The UI runs a **"Knight" visual theme**: monochrome stone/gold UI chrome (Marcellus SC display font, Crimson Pro body font, sharp bordered panels, no per-category colors), with color reserved for the pixel-art character progression (`assets/avatars/`) and the one deliberate exception (missed-day red). Navigation stayed as-is (header text-links, not a bottom tab bar) and screen names are unchanged -- only the visual language and the mentor's display name (now "Kael the Wise") changed.

## Stack

- React Native + Expo (SDK 57, TypeScript, `expo-router`)
- Zustand for state
- Supabase (Postgres + Auth + Realtime) via `@supabase/supabase-js`
- `expo-sqlite` for the offline cache / mutation queue
- `expo-notifications` for local reminder notifications
- Reanimated + Moti for motion
- Jest for unit tests (generator, rollover, task toggle, editor, stats, community logic)

## Setup

1. **Install dependencies**

   ```bash
   npm install --legacy-peer-deps
   ```

   (`--legacy-peer-deps` is required because `expo-router`'s web tooling pulls in a `react-dom` peer conflict unrelated to this app's native code.)

2. **Configure Supabase**

   Copy `.env.example` to `.env` and fill in your project's values:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   ```

3. **Run the database migration and seed**

   In the Supabase SQL editor (or via the CLI with the service role), run in order:

   1. `supabase/migrations/0001_init.sql` — creates all 7 tables and enables Row Level Security with policies on every one of them. The client uses the anon key directly, so this step is not optional.
   2. `supabase/seed_task_pool.sql` — seeds `task_pool` with 9 tasks per category (3 per difficulty tier). Must be run with the service role / SQL editor since `task_pool` has no client insert policy by design.
   3. `supabase/migrations/0002_notification_settings.sql` — adds `morning_notify_time`/`evening_notify_time` columns to `users` (Phase 4). No new RLS policies needed; the existing owner-scoped policies already cover the new columns.
   4. `supabase/migrations/0003_report_message_rpc.sql` — adds the `report_message(message_id)` `SECURITY DEFINER` function (final phase) and enables Realtime on `messages` via `alter publication supabase_realtime add table messages`. Safe to re-run; the Realtime step is wrapped to no-op if already added.
   5. `supabase/migrations/0004_coach.sql` — creates `coach_messages` (Coach feature) with RLS (select/insert scoped to `user_id = auth.uid()`, no update/delete, same pattern as every other user-owned table).

4. **Deploy the Coach feature's Edge Function** (only needed for the Mentor chat; skip if you're not using it yet)

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR-PROJECT-REF
   npx supabase secrets set GROQ_API_KEY=gsk_your_key_here
   npx supabase functions deploy coach-chat
   ```

   Get a free Groq API key at [console.groq.com](https://console.groq.com/keys) -- no credit card required. The key is stored only as a Supabase secret and is never in client code or `.env` (never prefix it `EXPO_PUBLIC_`, or it would ship inside the app bundle).

5. **Start the app**

   ```bash
   npm start
   ```

   Then open in Expo Go, an iOS simulator, or an Android emulator.

## Testing

```bash
npm test
```

Covers the program generator, rollover engine (multi-day-skip, hard-mode XP deduction floored at 0, idempotency), task editor guards, stats aggregation, community relative-timestamp formatting, and the Coach feature's rate-limit boundary + context-block builder -- all as pure, store/UI-independent logic.

For the Coach feature specifically, `scripts/verify-coach.ts` runs against your live Supabase project (same pattern as `scripts/verify-phase1.ts`) and checks what a unit test can't: RLS on `coach_messages` (account B cannot read or impersonate-insert account A's rows), that only *today's* messages count toward the rate limit, and that the context block reflects a real account's actual goal/streak/day data. Run with `npx tsx scripts/verify-coach.ts` once `0004_coach.sql` has been applied.

## Project structure

```
app/                          expo-router routes
  index.tsx                   routing gate (auth -> onboarding -> checklist)
  (auth)/                     sign-in / sign-up
  onboarding/                  8-step onboarding + program preview
  (app)/                      daily checklist (home), editor, stats, settings, community
src/
  theme/                      design tokens (accent, type scale, 8px grid)
  components/                  shared UI primitives
  constants/                   categories, tiers, levels, program constants
  types/                       domain types + hand-written Supabase schema types
  lib/                         supabase client, date/timezone helpers, offline cache, notifications, API layer
  stores/                      Zustand stores (auth, onboarding, program, progress, notifications, community)
  features/
    generator/                  one-shot 21-day program generator
    checklist/                   task toggle, rollover engine, XP/level helpers, UI
    onboarding/                  onboarding step UI
    editor/                      pool-swap / custom-task edit logic + bottom sheet
    stats/                       category breakdown, 21-day grid, day-detail modal
    settings/                    dependency-free time stepper
    community/                   message bubble, composer, relative-time formatting
    coach/                        Kael's chat bubble + "thinking" indicator
supabase/
  migrations/0001_init.sql       schema + RLS
  migrations/0002_notification_settings.sql   notification time columns
  migrations/0003_report_message_rpc.sql      report_message() RPC + Realtime
  migrations/0004_coach.sql       coach_messages table + RLS
  functions/coach-chat/           Groq proxy Edge Function (Deno) -- see Coach feature section
  seed_task_pool.sql             task content seed
```

## Coach feature (Mentor chat -- "Kael")

An additive feature: an in-app AI mentor chat, powered by Groq's free-tier API, proxied entirely server-side so the Groq key never reaches the client.

**Data layer**: `coach_messages` (`0004_coach.sql`), RLS-scoped to the owning user, no update/delete (a transcript is never edited after the fact).

**Rate limiting** (spec choice, documented in the migration): a count query against `coach_messages` filtered to "today," not a separate counter table. A counter table needs a reset job to stay correct; a count query is stateless and can't drift, and even at scale the query stays a cheap index scan indefinitely (see `coach_messages_user_created_idx`). "Today" is computed in the *user's own timezone* via `supabase/functions/coach-chat/rateLimit.ts`'s `startOfDayInTimezone`, the same DST-safe technique used throughout this app's rollover logic.

**Server-side proxy** — `supabase/functions/coach-chat/` (Supabase Edge Function, Deno):
- `constants.ts` — the system prompt (pasted exactly as specified, never paraphrased), `DAILY_MESSAGE_CAP` (3, named + easy to tune), and the two in-character fallback messages.
- `context.ts` / `rateLimit.ts` — pure, Deno-API-free logic, unit tested under Jest even though they ship inside a Deno function.
- `index.ts` — orchestrates: auth via the forwarded user JWT (so every query runs under that user's own RLS -- the function itself never needs a service-role key), rate-limit check, context building (day/streak/goal/difficulty/weak categories), last-10-message history fetch, the Groq chat-completions call, persistence of both turns, and the graceful in-character fallback on any Groq failure (real error logged server-side only, per spec).
- **Model choice**: `llama-3.3-70b-versatile` -- verified against Groq's current free-tier lineup (not assumed from training data) as their general-purpose default for conversational/advice quality. `llama-3.1-8b-instant` is the documented one-line fallback if daily volume ever needs to exceed Groq's free-tier 1,000-requests/day cap on the 70B model.

**Client**: `src/stores/coachStore.ts` (history load + optimistic send), `src/features/coach/` (chat bubble, "Kael is thinking..." indicator), `app/(app)/mentor.tsx`.

**Welcome message**: sent once, from `submitOnboarding()` in `src/lib/api.ts`, immediately after the program/progress rows are created (not at raw sign-up, since only onboarding gives Kael a real `goal_text` to personalize with). It's a static template, not a live Groq call, and is inserted directly into `coach_messages` with `role: 'assistant'` -- so it never counts toward the daily message cap, which only applies to actual Edge Function calls.

**Deliberate deviations from the feature brief**, both because this app has no existing pattern for them and introducing one would contradict "match the existing theme tokens, no new colors introduced":
- No bottom tab bar exists anywhere in this app (all navigation is header text-links, e.g. Stats/Edit/Community/Settings) -- "Mentor" was added as a fifth header link rather than inventing a new bottom-nav paradigm for just this feature.
- No "pixel-bordered" style or "Mana Green" color exist in `src/theme/tokens.ts` -- Kael's messages use the existing `colors.accent` for his avatar/border instead, consistent with the rest of the app's single-accent design system.

**Note**: the system prompt's identity line was updated to "You are Kael the Wise, the Mentor..." (all other wording unchanged, per the original exact-prompt requirement). If you already deployed `coach-chat` before this change, redeploy with `npx supabase functions deploy coach-chat` to pick it up.

**Verification**: `scripts/verify-coach.ts` (see Testing section above) covers RLS and rate-limit-boundary correctness and real-data context building against your live project. It cannot verify the Edge Function itself (Deno-only, needs your deployed function + `GROQ_API_KEY` secret) or an actual Groq reply -- for that, once deployed, have a real conversation as a test account and confirm: Kael references your actual streak/day/goal, a simulated distress-language message triggers the crisis-resource fallback instead of in-character coaching, and hitting the daily cap shows the graceful limit message instead of a raw error.

## Notes / known limitations

- Message reporting goes through the `report_message(message_id)` `SECURITY DEFINER` Postgres function (`0003_report_message_rpc.sql`), not a column-scoped RLS policy -- Postgres RLS filters rows, not columns, so there's no such thing as an update policy scoped to just the `reported` column.
- The community channel's rate limiting is client-side only (10s send cooldown) per spec -- spam-friction, not abuse-proof. No server-side rate limiting in MVP.
- Reported messages are never auto-hidden; they stay visible with a small "Reported" tag, per spec (no moderation team/dashboard in MVP -- review via a raw Supabase table query).
- Notifications are local-only (`expo-notifications` scheduled local notifications, no push/server infra), and are rescheduled client-side on toggle/rollover/foreground rather than via a background task -- see `src/lib/notifications.ts` for why.
- `expo-notifications` throws at *require* time on Android in Expo Go (SDK 53+ dropped remote-push support there, and the module's own init code throws instead of just the push APIs it removed). `src/lib/notifications.ts` requires it lazily inside a try/catch so that failure degrades to "reminders disabled" instead of crashing the whole app; Settings shows a note when this happens. A custom dev client build (`expo prebuild` / EAS) gets full notification support on Android; iOS via Expo Go is unaffected.
- The Settings time picker is a dependency-free +/-30-minute stepper rather than a native date/time picker, so the app keeps working in plain Expo Go without a custom dev client build.
- App icons/splash assets are not included yet — cosmetic, not required to validate the core loop.
