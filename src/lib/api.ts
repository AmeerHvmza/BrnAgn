import { supabase } from './supabase';
import { generateCommunityHandle } from './communityHandle';
import { generateProgram } from '../features/generator/generateProgram';
import { Category, DifficultyMode, Tier } from '../constants/categories';
import { CategoryLevels, CoachMessage, Message, ProgramDay, Progress, TaskPoolItem } from '../types/domain';
import { todayInTimezone } from './date';

/** Creates the users row on first sign-up. community_handle uniqueness is enforced with a retry loop. */
export async function ensureUserRow(userId: string, email: string, timezone: string) {
  const { data: existing } = await supabase.from('users').select('id').eq('id', userId).maybeSingle();
  if (existing) return;

  for (let attempt = 0; attempt < 5; attempt++) {
    const { error } = await supabase.from('users').insert({
      id: userId,
      email,
      community_handle: generateCommunityHandle(),
      timezone,
    });
    if (!error) return;
    if (error.code !== '23505') throw error; // Not a unique-violation on community_handle -> real error.
  }
  throw new Error('Could not allocate a unique community handle after 5 attempts.');
}

/** Onboarding-complete flag per spec 3.1: existence of a progress row, not just users/profile_answers. */
export async function hasCompletedOnboarding(userId: string): Promise<boolean> {
  const { data } = await supabase.from('progress').select('user_id').eq('user_id', userId).maybeSingle();
  return !!data;
}

/**
 * Static template, not a live Groq call -- simpler and cheaper, and this
 * message doesn't need to be dynamic, just personalized with the goal the
 * user just entered. Sent once, from the system, so it never counts toward
 * the daily message cap (that cap only applies to Edge Function calls).
 */
function buildWelcomeMessage(goalText: string): string {
  return `Your path begins now. Twenty-one days, three levels, one goal: ${goalText}. I'm Kael — I'll be here when you need a hand, up to three times a day. Let's get to work.`;
}

export interface SubmitOnboardingInput {
  userId: string;
  timezone: string;
  categoryLevels: CategoryLevels;
  goalText: string;
  difficultyMode: DifficultyMode;
}

export async function submitOnboarding({
  userId,
  timezone,
  categoryLevels,
  goalText,
  difficultyMode,
}: SubmitOnboardingInput): Promise<{ days: ProgramDay[]; progress: Progress }> {
  const programStartDate = todayInTimezone(timezone);

  const { error: usersError } = await supabase
    .from('users')
    .update({ timezone, program_start_date: programStartDate })
    .eq('id', userId);
  if (usersError) throw usersError;

  const { error: profileError } = await supabase.from('profile_answers').upsert({
    user_id: userId,
    sleep_level: categoryLevels.sleep,
    water_level: categoryLevels.water,
    exercise_level: categoryLevels.exercise,
    screen_time_level: categoryLevels.screen_time,
    mind_level: categoryLevels.mind,
    shower_level: categoryLevels.shower,
    goal_text: goalText,
  });
  if (profileError) throw profileError;

  const { data: taskPool, error: poolError } = await supabase.from('task_pool').select('*');
  if (poolError) throw poolError;
  if (!taskPool || taskPool.length === 0) {
    throw new Error('task_pool is empty. Run supabase/seed_task_pool.sql before onboarding can generate a program.');
  }

  const { days } = generateProgram({ categoryLevels, taskPool: taskPool as TaskPoolItem[] });

  const { error: daysError } = await supabase.from('program_days').insert(
    days.map((d) => ({
      user_id: userId,
      day_number: d.day_number,
      tasks: d.tasks,
      day_status: d.day_status,
    }))
  );
  if (daysError) throw daysError;

  const progress: Progress = {
    user_id: userId,
    current_streak: 0,
    best_streak: 0,
    total_xp: 0,
    level: 1,
    difficulty_mode: difficultyMode,
    last_rollover_date: programStartDate,
  };
  const { error: progressError } = await supabase.from('progress').insert({
    user_id: userId,
    current_streak: 0,
    best_streak: 0,
    total_xp: 0,
    level: 1,
    difficulty_mode: difficultyMode,
    last_rollover_date: programStartDate,
  });
  if (progressError) throw progressError;

  // Sent by the system at onboarding completion (not sign-up), since only
  // now do we have a real goal_text to personalize with. Non-critical: a
  // failure here shouldn't block the user from reaching their program.
  const { error: welcomeError } = await supabase.from('coach_messages').insert({
    user_id: userId,
    role: 'assistant',
    content: buildWelcomeMessage(goalText),
  });
  if (welcomeError) console.warn('[submitOnboarding] Failed to insert Kael welcome message:', welcomeError);

  const insertedDays: ProgramDay[] = days.map((d, i) => ({
    id: `pending-${i}`,
    user_id: userId,
    day_number: d.day_number,
    tasks: d.tasks,
    day_status: d.day_status,
  }));

  return { days: insertedDays, progress };
}

export async function fetchProgramDays(userId: string): Promise<ProgramDay[]> {
  const { data, error } = await supabase
    .from('program_days')
    .select('*')
    .eq('user_id', userId)
    .order('day_number', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as ProgramDay[];
}

export async function fetchProgress(userId: string): Promise<Progress | null> {
  const { data, error } = await supabase.from('progress').select('*').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as Progress | null;
}

export async function fetchUserTimezoneAndStart(
  userId: string
): Promise<{ timezone: string; program_start_date: string | null }> {
  const { data, error } = await supabase
    .from('users')
    .select('timezone, program_start_date')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function persistDayUpdate(userId: string, day: ProgramDay) {
  const { error } = await supabase
    .from('program_days')
    .update({ tasks: day.tasks, day_status: day.day_status })
    .eq('user_id', userId)
    .eq('day_number', day.day_number);
  if (error) throw error;
}

/**
 * Pool-swap alternatives for the editor (spec 3.6): other task_pool rows for
 * the same category/tier as the task being replaced, excluding itself.
 */
export async function fetchPoolAlternatives(
  category: Category,
  tier: Tier,
  excludePoolTaskId: string | null
): Promise<TaskPoolItem[]> {
  let query = supabase.from('task_pool').select('*').eq('category', category).eq('difficulty_tier', tier);
  if (excludePoolTaskId) query = query.neq('id', excludePoolTaskId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as TaskPoolItem[];
}

export interface NotificationSettings {
  morning_notify_time: string;
  evening_notify_time: string;
}

/** Notification time preferences (spec 3.8 / 4.7), stored on the user's own row. */
export async function fetchNotificationSettings(userId: string): Promise<NotificationSettings> {
  const { data, error } = await supabase
    .from('users')
    .select('morning_notify_time, evening_notify_time')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function updateNotificationSettings(userId: string, settings: Partial<NotificationSettings>) {
  const { error } = await supabase.from('users').update(settings).eq('id', userId);
  if (error) throw error;
}

/** Community channel (spec 3.9): a single global feed, newest last. */
export async function fetchMessages(limit = 100): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Message[];
}

export async function fetchCommunityHandle(userId: string): Promise<string> {
  const { data, error } = await supabase.from('users').select('community_handle').eq('id', userId).single();
  if (error) throw error;
  return data.community_handle;
}

export async function postMessage(userId: string, communityHandle: string, content: string): Promise<void> {
  const { error } = await supabase.from('messages').insert({
    user_id: userId,
    community_handle: communityHandle,
    content,
  });
  if (error) throw error;
}

/**
 * Flags a message for manual review (spec 3.9). Goes through the
 * `report_message` SECURITY DEFINER function rather than a direct UPDATE --
 * RLS deliberately has no client-side update policy on `messages` at all
 * (see 0001_init.sql / 0003_report_message_rpc.sql for why).
 */
export async function reportMessage(messageId: string): Promise<void> {
  const { error } = await supabase.rpc('report_message', { message_id: messageId });
  if (error) throw error;
}

/** Mentor (Kael) chat history for this user, oldest first, so it persists across sessions. */
export async function fetchCoachMessages(userId: string): Promise<CoachMessage[]> {
  const { data, error } = await supabase
    .from('coach_messages')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CoachMessage[];
}

export interface CoachChatResponse {
  reply: string;
  rateLimited?: boolean;
  error?: boolean;
}

/**
 * Calls the `coach-chat` Edge Function, which proxies Groq server-side so the
 * API key never reaches the client. The function handles rate-limiting,
 * context-building, and persistence itself -- this is just the transport.
 */
export async function sendCoachMessage(message: string): Promise<CoachChatResponse> {
  const { data, error } = await supabase.functions.invoke<CoachChatResponse>('coach-chat', {
    body: { message },
  });
  if (error) throw error;
  if (!data) throw new Error('coach-chat returned no data.');
  return data;
}

export async function persistProgress(userId: string, progress: Progress) {
  const { error } = await supabase
    .from('progress')
    .update({
      current_streak: progress.current_streak,
      best_streak: progress.best_streak,
      total_xp: progress.total_xp,
      level: progress.level,
      last_rollover_date: progress.last_rollover_date,
    })
    .eq('user_id', userId);
  if (error) throw error;
}
