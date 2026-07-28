/**
 * Coach feature verification script. Same rationale as scripts/verify-phase1.ts
 * and scripts/verify-phase2-editor.ts: no simulator/emulator or deployed Edge
 * Function credentials are available in this environment, so this verifies
 * everything that CAN be checked directly against your live Supabase project:
 *
 *   1. RLS on coach_messages: account B cannot read account A's messages,
 *      and cannot insert a row impersonating account A.
 *   2. The daily rate-limit boundary: inserts messages spanning "yesterday"
 *      and "today" (in account A's own timezone), then reproduces the EXACT
 *      count query coach-chat/index.ts runs, using the real, unmodified
 *      startOfDayInTimezone() helper -- confirms only today's messages count
 *      toward the cap, and that hitting DAILY_MESSAGE_CAP is detected.
 *   3. Context building: fetches account A's REAL profile_answers/progress/
 *      program_days and runs the real, unmodified buildContextBlock() to
 *      confirm it reflects actual goal/streak/day data, not placeholders.
 *
 * What this script CANNOT verify (needs your live deployment):
 *   - The Edge Function itself, since it's Deno-only and needs GROQ_API_KEY
 *     as a Supabase secret (never checked into this repo).
 *   - An actual Groq reply, or the crisis-resource override behavior.
 *   See the "Manual" section in the coach feature notes for those steps.
 *
 * Run with: npx tsx scripts/verify-coach.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { startOfDayInTimezone } from '../supabase/functions/coach-chat/rateLimit';
import { buildContextBlock, ProfileAnswersRow } from '../supabase/functions/coach-chat/context';
import { DAILY_MESSAGE_CAP } from '../supabase/functions/coach-chat/constants';

const envPath = path.resolve(__dirname, '../.env');
for (const line of fs.readFileSync(envPath, 'utf-8').split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eq = trimmed.indexOf('=');
  if (eq === -1) continue;
  process.env[trimmed.slice(0, eq)] = trimmed.slice(eq + 1);
}

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

function log(section: string, obj?: unknown) {
  console.log(`\n=== ${section} ===`);
  if (obj !== undefined) console.log(JSON.stringify(obj, null, 2));
}

async function main() {
  const emailA = 'testa+brnagn@qavi.com';
  const emailB = 'testb+brnagn@qavi.com';
  const password = 'brnagn123';

  const clientA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const clientB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  const { data: signInA, error: errA } = await clientA.auth.signInWithPassword({ email: emailA, password });
  if (errA) throw errA;
  const userIdA = signInA.user!.id;
  log('Signed in as Account A', { userId: userIdA });

  const { data: signInB, error: errB } = await clientB.auth.signInWithPassword({ email: emailB, password });
  if (errB) throw errB;
  const userIdB = signInB.user!.id;
  log('Signed in as Account B', { userId: userIdB });

  // Clean up any messages from a previous partial run of this script.
  await clientA.from('coach_messages').delete().eq('user_id', userIdA);

  // -------------------------------------------------------------------
  // 1. RLS
  // -------------------------------------------------------------------
  const { data: seedMessage, error: seedErr } = await clientA
    .from('coach_messages')
    .insert({ user_id: userIdA, role: 'user', content: 'RLS probe message from account A' })
    .select()
    .single();
  if (seedErr) throw seedErr;
  log('Account A seeded one coach_messages row', seedMessage);

  const { data: bReadsA, error: bReadErr } = await clientB
    .from('coach_messages')
    .select('*')
    .eq('user_id', userIdA);
  log('RLS CHECK -- Account B selecting Account A rows by user_id (should be empty, no error)', {
    rows: bReadsA,
    error: bReadErr?.message ?? null,
    pass: !bReadErr && (bReadsA?.length ?? 0) === 0,
  });

  const { error: bInsertErr } = await clientB
    .from('coach_messages')
    .insert({ user_id: userIdA, role: 'user', content: 'impersonation attempt' });
  log('RLS CHECK -- Account B inserting a row AS Account A (must be rejected)', {
    rejected: !!bInsertErr,
    errorMessage: bInsertErr?.message ?? null,
    pass: !!bInsertErr,
  });

  // -------------------------------------------------------------------
  // 2. Daily rate-limit boundary
  // -------------------------------------------------------------------
  const { data: userRow } = await clientA.from('users').select('timezone').eq('id', userIdA).single();
  const timezone = userRow!.timezone;
  const startOfToday = startOfDayInTimezone(timezone);
  log('Account A timezone + computed start-of-today boundary', {
    timezone,
    startOfTodayUTC: startOfToday.toISOString(),
  });

  const yesterday = new Date(startOfToday.getTime() - 12 * 60 * 60 * 1000).toISOString();
  await clientA.from('coach_messages').insert({
    user_id: userIdA,
    role: 'user',
    content: 'a message from yesterday, must not count toward today\'s cap',
    created_at: yesterday,
  });

  // Insert exactly DAILY_MESSAGE_CAP 'today' messages -- one below the cap
  // that seeded row from step 1 already counts as one, so top up the rest.
  const remaining = DAILY_MESSAGE_CAP - 1;
  const todaysRows = Array.from({ length: remaining }, (_, i) => ({
    user_id: userIdA,
    role: 'user' as const,
    content: `today message #${i + 2}`,
  }));
  await clientA.from('coach_messages').insert(todaysRows);

  const { count: todaysCount } = await clientA
    .from('coach_messages')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userIdA)
    .eq('role', 'user')
    .gte('created_at', startOfToday.toISOString());

  log('RATE LIMIT CHECK -- count of TODAY-only user messages (yesterday excluded)', {
    todaysCount,
    DAILY_MESSAGE_CAP,
    wouldBeRateLimited: (todaysCount ?? 0) >= DAILY_MESSAGE_CAP,
    pass: todaysCount === DAILY_MESSAGE_CAP,
  });

  // -------------------------------------------------------------------
  // 3. Context building reflects REAL data
  // -------------------------------------------------------------------
  const { data: profileAnswers } = await clientA.from('profile_answers').select('*').eq('user_id', userIdA).maybeSingle();
  const { data: progress } = await clientA.from('progress').select('current_streak, difficulty_mode').eq('user_id', userIdA).maybeSingle();
  const { data: activeDay } = await clientA
    .from('program_days')
    .select('day_number')
    .eq('user_id', userIdA)
    .eq('day_status', 'active')
    .maybeSingle();

  const contextBlock = buildContextBlock({
    dayNumber: activeDay?.day_number ?? null,
    currentStreak: progress?.current_streak ?? 0,
    difficultyMode: progress?.difficulty_mode ?? 'easy',
    goalText: profileAnswers?.goal_text ?? null,
    profileAnswers: (profileAnswers as ProfileAnswersRow | null) ?? null,
  });
  log('CONTEXT BLOCK built from Account A\'s REAL onboarding/progress/program data', { contextBlock });

  // Clean up so a re-run of this script starts fresh.
  await clientA.from('coach_messages').delete().eq('user_id', userIdA);
  log('Cleaned up all coach_messages rows created by this script');
}

main().catch((err) => {
  console.error('\nVERIFICATION SCRIPT FAILED:', err);
  process.exit(1);
});
