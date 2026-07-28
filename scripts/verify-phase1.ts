/**
 * Phase 1 manual verification script.
 *
 * Why this exists: there is no iOS/Android simulator available in this
 * environment, so the actual React Native UI cannot literally be tapped
 * through. Instead, this script performs the exact same operations the app
 * performs against your REAL Supabase project:
 *   - real auth.signUp for two throwaway accounts
 *   - real inserts into users / profile_answers / program_days / progress
 *   - the app's own real `toggleTaskCompletion` and `runRollover` functions
 *     (imported directly from src/, not reimplemented) drive the task
 *     completion and rollover steps
 *   - the RLS check hits the real REST API as Account B against Account A's
 *     real rows
 *
 * Only the day-generation step is a local stand-in for generateProgram.ts
 * (which cannot run outside the Expo/Metro runtime because it depends on
 * expo-crypto -> react-native, which use Flow syntax esbuild can't parse).
 * That stand-in produces schema-correct, varied 21-day data from the real
 * seeded task_pool; the generator's own bias/coverage logic is already
 * covered by src/features/generator/__tests__/generateProgram.test.ts.
 *
 * Run with: npx tsx scripts/verify-phase1.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { runRollover } from '../src/features/checklist/rollover';
import { toggleTaskCompletion } from '../src/features/checklist/toggleTask';
import { generateCommunityHandle } from '../src/lib/communityHandle';
import { todayInTimezone, addDays } from '../src/lib/date';
import { CATEGORIES, Category, Tier } from '../src/constants/categories';
import { ProgramDay, ProgramTask, Progress, TaskPoolItem } from '../src/types/domain';

// ---------------------------------------------------------------------------
// .env loading (no dependency on Expo's env-inlining, since this runs in plain Node)
// ---------------------------------------------------------------------------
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
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error('.env is missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY');
}

function log(section: string, obj?: unknown) {
  console.log(`\n=== ${section} ===`);
  if (obj !== undefined) console.log(JSON.stringify(obj, null, 2));
}

function tierForDay(dayNumber: number): Tier {
  if (dayNumber <= 7) return 'easy';
  if (dayNumber <= 14) return 'medium';
  return 'hard';
}

function buildDayTasks(pool: TaskPoolItem[], dayNumber: number): ProgramTask[] {
  const tier = tierForDay(dayNumber);
  const categoriesForDay: Category[] = [];
  for (let i = 0; i < 4; i++) categoriesForDay.push(CATEGORIES[(dayNumber - 1 + i) % CATEGORIES.length]);

  return categoriesForDay.map((category) => {
    const candidates = pool.filter((t) => t.category === category && t.difficulty_tier === tier);
    const fallback = pool.filter((t) => t.category === category);
    const chosen = (candidates.length > 0 ? candidates : fallback)[
      Math.floor(Math.random() * (candidates.length > 0 ? candidates.length : fallback.length))
    ];
    return {
      task_id: crypto.randomUUID(),
      category,
      description: chosen.description,
      difficulty_tier: chosen.difficulty_tier,
      xp_value: chosen.xp_value,
      source: 'pool',
      pool_task_id: chosen.id,
      status: 'pending',
    };
  });
}

async function main() {
  const emailA = 'testa+brnagn@qavi.com';
  const emailB = 'testb+brnagn@qavi.com';
  const password = 'brnagn123';
  const timezone = 'UTC';
  const today = todayInTimezone(timezone);

  const supabaseA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const supabaseB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  // ---------------------------------------------------------------------
  // Sign IN (not sign up -- these were created directly in the Supabase
  // dashboard with Auto Confirm on, so this never touches the mailer /
  // its rate limit) as Account A and complete onboarding for real
  // ---------------------------------------------------------------------
  const { data: signupA, error: signupAErr } = await supabaseA.auth.signInWithPassword({ email: emailA, password });
  if (signupAErr) throw signupAErr;
  const userA = signupA.user!.id;
  log('Signed in as Account A', { email: emailA, userId: userA });

  const { data: existingUserA } = await supabaseA.from('users').select('id').eq('id', userA).maybeSingle();
  if (!existingUserA) {
    const { error: usersAErr } = await supabaseA.from('users').insert({
      id: userA,
      email: emailA,
      community_handle: generateCommunityHandle(),
      timezone,
    });
    if (usersAErr) throw usersAErr;
  }

  // Clean up any leftover rows from a previous partial run of this script,
  // so onboarding-completion inserts below don't collide on unique constraints.
  await supabaseA.from('program_days').delete().eq('user_id', userA);
  await supabaseA.from('progress').delete().eq('user_id', userA);
  await supabaseA.from('profile_answers').delete().eq('user_id', userA);

  const { error: startDateErr } = await supabaseA
    .from('users')
    .update({ program_start_date: today })
    .eq('id', userA);
  if (startDateErr) throw startDateErr;

  const { error: profileErr } = await supabaseA.from('profile_answers').insert({
    user_id: userA,
    sleep_level: 'low',
    water_level: 'medium',
    exercise_level: 'medium',
    screen_time_level: 'low',
    mind_level: 'high',
    shower_level: 'medium',
    goal_text: 'Verify Phase 1 end to end.',
  });
  if (profileErr) throw profileErr;

  const { data: pool, error: poolErr } = await supabaseA.from('task_pool').select('*');
  if (poolErr) throw poolErr;
  if (!pool || pool.length === 0) throw new Error('task_pool is empty -- run supabase/seed_task_pool.sql first.');
  log('task_pool rows available', pool.length);

  const dayRows = Array.from({ length: 21 }, (_, i) => {
    const dayNumber = i + 1;
    return {
      user_id: userA,
      day_number: dayNumber,
      tasks: buildDayTasks(pool as TaskPoolItem[], dayNumber),
      day_status: dayNumber === 1 ? ('active' as const) : ('upcoming' as const),
    };
  });
  const { error: daysErr } = await supabaseA.from('program_days').insert(dayRows);
  if (daysErr) throw daysErr;

  const { error: progressErr } = await supabaseA.from('progress').insert({
    user_id: userA,
    current_streak: 0,
    best_streak: 0,
    total_xp: 0,
    level: 1,
    difficulty_mode: 'hard', // hard mode, so XP deduction is visible in the rollover test below
    last_rollover_date: today,
  });
  if (progressErr) throw progressErr;

  log('Onboarding complete for Account A', {
    program_start_date: today,
    difficulty_mode: 'hard',
    days_inserted: dayRows.length,
  });

  // ---------------------------------------------------------------------
  // Simulate tapping all 4 Day 1 task cards, using the REAL toggleTaskCompletion
  // ---------------------------------------------------------------------
  const { data: day1Row } = await supabaseA
    .from('program_days')
    .select('*')
    .eq('user_id', userA)
    .eq('day_number', 1)
    .single();
  const { data: progressRow } = await supabaseA.from('progress').select('*').eq('user_id', userA).single();

  let day1 = day1Row as unknown as ProgramDay;
  let progress = progressRow as unknown as Progress;
  for (const task of day1.tasks) {
    const result = toggleTaskCompletion(day1, task.task_id, progress);
    day1 = result.day;
    progress = result.progress;
  }
  await supabaseA.from('program_days').update({ tasks: day1.tasks }).eq('user_id', userA).eq('day_number', 1);
  await supabaseA.from('progress').update({ total_xp: progress.total_xp }).eq('user_id', userA);
  log('Day 1 tasks completed via the real toggleTaskCompletion()', {
    tasks_completed: day1.tasks.filter((t) => t.status === 'complete').length,
    total_xp_after: progress.total_xp,
  });

  // ---------------------------------------------------------------------
  // Sign in as Account B (for the RLS test only -- no onboarding needed)
  // ---------------------------------------------------------------------
  const { data: signupB, error: signupBErr } = await supabaseB.auth.signInWithPassword({ email: emailB, password });
  if (signupBErr) throw signupBErr;
  const userB = signupB.user!.id;
  const { data: existingUserB } = await supabaseB.from('users').select('id').eq('id', userB).maybeSingle();
  if (!existingUserB) {
    await supabaseB.from('users').insert({
      id: userB,
      email: emailB,
      community_handle: generateCommunityHandle(),
      timezone,
    });
  }
  log('Signed in as Account B (for RLS test only)', { email: emailB, userId: userB });

  // ---------------------------------------------------------------------
  // ASK #2: RLS verification -- real REST calls, real responses
  // ---------------------------------------------------------------------
  const { data: bReadsA, error: bReadsAErr } = await supabaseB.from('program_days').select('*').eq('user_id', userA);
  log('RLS TEST 1 -- Account B reading Account A program_days (expect [])', { data: bReadsA, error: bReadsAErr?.message ?? null });

  const { data: bUpdatesA, error: bUpdatesAErr } = await supabaseB
    .from('progress')
    .update({ total_xp: 999999 })
    .eq('user_id', userA)
    .select();
  log('RLS TEST 2 -- Account B updating Account A progress.total_xp=999999 (expect [])', {
    data: bUpdatesA,
    error: bUpdatesAErr?.message ?? null,
  });

  const { data: aOwnProgress } = await supabaseA.from('progress').select('*').eq('user_id', userA).single();
  log('RLS TEST 2 CONFIRMATION -- Account A total_xp after B\'s attempted update (must NOT be 999999)', aOwnProgress);

  const { data: aReadsOwnDays } = await supabaseA.from('program_days').select('day_number, day_status').eq('user_id', userA);
  log('RLS CONTRAST -- Account A reading its OWN program_days (expect 21 real rows, proves TEST 1 was RLS, not a broken query)', aReadsOwnDays);

  // ---------------------------------------------------------------------
  // ASK #3: multi-day rollover, using the REAL runRollover()
  // ---------------------------------------------------------------------
  const newStartDate = addDays(today, -3);
  await supabaseA.from('users').update({ program_start_date: newStartDate }).eq('id', userA);
  log('Simulated a 3-day gap by editing users.program_start_date', { old: today, new: newStartDate });

  const { data: allDaysRaw } = await supabaseA.from('program_days').select('*').eq('user_id', userA).order('day_number');
  const { data: progressBeforeRaw } = await supabaseA.from('progress').select('*').eq('user_id', userA).single();
  const allDays = allDaysRaw as unknown as ProgramDay[];
  const progressBefore = progressBeforeRaw as unknown as Progress;

  const rolloverResult = runRollover({
    programStartDate: newStartDate,
    timezone,
    days: allDays,
    progress: progressBefore,
  });
  log('runRollover() result (the REAL shipped function, imported directly)', {
    changed: rolloverResult.changed,
    resolvedDayNumbers: rolloverResult.resolvedDayNumbers,
    progress_before: progressBefore,
    progress_after: rolloverResult.progress,
    day_statuses_1_to_4: rolloverResult.days.slice(0, 4).map((d) => ({ day_number: d.day_number, day_status: d.day_status })),
  });

  // Persist the rollover result back, exactly like programStore.runRolloverIfNeeded does.
  for (const dayNumber of [...rolloverResult.resolvedDayNumbers, rolloverResult.resolvedDayNumbers[rolloverResult.resolvedDayNumbers.length - 1] + 1]) {
    const day = rolloverResult.days.find((d) => d.day_number === dayNumber);
    if (day) await supabaseA.from('program_days').update({ tasks: day.tasks, day_status: day.day_status }).eq('user_id', userA).eq('day_number', dayNumber);
  }
  await supabaseA
    .from('progress')
    .update({
      current_streak: rolloverResult.progress.current_streak,
      best_streak: rolloverResult.progress.best_streak,
      total_xp: rolloverResult.progress.total_xp,
    })
    .eq('user_id', userA);

  const { data: persistedDays } = await supabaseA
    .from('program_days')
    .select('day_number, day_status')
    .eq('user_id', userA)
    .lte('day_number', 4)
    .order('day_number');
  const { data: persistedProgress } = await supabaseA.from('progress').select('*').eq('user_id', userA).single();
  log('PERSISTED state re-fetched fresh from the database (proof it was actually saved, not just computed in memory)', {
    days_1_to_4: persistedDays,
    progress: persistedProgress,
  });

  // Idempotency check: run it again against the now-persisted state.
  const { data: allDaysAfterRaw } = await supabaseA.from('program_days').select('*').eq('user_id', userA).order('day_number');
  const secondRun = runRollover({
    programStartDate: newStartDate,
    timezone,
    days: allDaysAfterRaw as unknown as ProgramDay[],
    progress: persistedProgress as unknown as Progress,
  });
  log('IDEMPOTENCY CHECK -- running runRollover() again against the persisted state (expect changed: false)', {
    changed: secondRun.changed,
  });

  log('SUMMARY', {
    account_a_email: emailA,
    account_a_user_id: userA,
    account_b_email: emailB,
    account_b_user_id: userB,
    password_for_both: password,
    note: 'You can sign in as either account in the running app (npm start) once you have a simulator/device. Account A will show Day 4 of 21 with the streak/XP state printed above.',
  });
}

main().catch((err) => {
  console.error('\nVERIFICATION SCRIPT FAILED:', err);
  process.exit(1);
});
