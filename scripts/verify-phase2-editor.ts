/**
 * Phase 2 (program editor) manual verification script. Same rationale as
 * scripts/verify-phase1.ts: no simulator/emulator is available in this
 * environment, so this drives the REAL, unmodified swapPoolTask/setCustomTask
 * functions against the REAL Supabase project (Account A from Phase 1),
 * imported directly from src/ -- nothing here is reimplemented.
 *
 * Run with: npx tsx scripts/verify-phase2-editor.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { swapPoolTask, setCustomTask } from '../src/features/editor/editTask';
import { tierForDayNumber } from '../src/constants/categories';
import { ProgramDay, TaskPoolItem } from '../src/types/domain';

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
  const password = 'brnagn123';
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });

  const { data: signIn, error: signInErr } = await supabase.auth.signInWithPassword({ email: emailA, password });
  if (signInErr) throw signInErr;
  const userId = signIn.user!.id;
  log('Signed in as Account A', { userId });

  const { data: allDaysRaw } = await supabase.from('program_days').select('*').eq('user_id', userId).order('day_number');
  const allDays = allDaysRaw as unknown as ProgramDay[];
  const activeDay = allDays.find((d) => d.day_status === 'active')!;
  const upcomingDays = allDays.filter((d) => d.day_status === 'upcoming');
  const swapDay = upcomingDays[0];
  const customDay = upcomingDays[1];
  log('Active day (should be locked)', { day_number: activeDay.day_number, day_status: activeDay.day_status });
  log('Two upcoming days picked for editing', {
    swapDay: swapDay.day_number,
    customDay: customDay.day_number,
  });

  // -------------------------------------------------------------------
  // Guard check: editing the ACTIVE day must throw, at the logic layer,
  // not just be hidden in the UI.
  // -------------------------------------------------------------------
  const activeTask = activeDay.tasks[0];
  let guardThrew = false;
  try {
    swapPoolTask(activeDay, activeTask.task_id, {
      id: 'fake',
      category: activeTask.category,
      description: 'should never apply',
      difficulty_tier: activeTask.difficulty_tier,
      xp_value: 999,
    });
  } catch {
    guardThrew = true;
  }
  log('GUARD CHECK -- swapPoolTask() on the ACTIVE day must throw', { threw: guardThrew });

  // -------------------------------------------------------------------
  // Path 1: pool swap on a real upcoming day
  // -------------------------------------------------------------------
  const targetTask = swapDay.tasks[0];
  const { data: alternativesRaw } = await supabase
    .from('task_pool')
    .select('*')
    .eq('category', targetTask.category)
    .eq('difficulty_tier', targetTask.difficulty_tier)
    .neq('id', targetTask.pool_task_id ?? '');
  const alternatives = alternativesRaw as unknown as TaskPoolItem[];
  const replacement = alternatives[0];
  log('Task being replaced', { description: targetTask.description, pool_task_id: targetTask.pool_task_id });
  log('Chosen replacement from real task_pool', replacement);

  const swappedDay = swapPoolTask(swapDay, targetTask.task_id, replacement);
  await supabase.from('program_days').update({ tasks: swappedDay.tasks }).eq('user_id', userId).eq('day_number', swapDay.day_number);

  const { data: persistedSwapDay } = await supabase
    .from('program_days')
    .select('tasks')
    .eq('user_id', userId)
    .eq('day_number', swapDay.day_number)
    .single();
  const persistedSwapTask = (persistedSwapDay!.tasks as ProgramDay['tasks']).find((t) => t.task_id === targetTask.task_id);
  log('PERSISTED pool-swap result, re-fetched fresh from the database', persistedSwapTask);

  // -------------------------------------------------------------------
  // Path 2: custom task on a different real upcoming day
  // -------------------------------------------------------------------
  const customTargetTask = customDay.tasks[0];
  const dayTier = tierForDayNumber(customDay.day_number);
  const customizedDay = setCustomTask(customDay, customTargetTask.task_id, 'Write in my journal for 10 minutes about today', dayTier);
  await supabase
    .from('program_days')
    .update({ tasks: customizedDay.tasks })
    .eq('user_id', userId)
    .eq('day_number', customDay.day_number);

  const { data: persistedCustomDay } = await supabase
    .from('program_days')
    .select('tasks')
    .eq('user_id', userId)
    .eq('day_number', customDay.day_number)
    .single();
  const persistedCustomTask = (persistedCustomDay!.tasks as ProgramDay['tasks']).find((t) => t.task_id === customTargetTask.task_id);
  log('PERSISTED custom-task result, re-fetched fresh from the database', persistedCustomTask);
}

main().catch((err) => {
  console.error('\nVERIFICATION SCRIPT FAILED:', err);
  process.exit(1);
});
