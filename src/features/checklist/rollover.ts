import { PROGRAM_LENGTH_DAYS } from '../../constants/categories';
import { expectedDayNumber } from '../../lib/date';
import { ProgramDay, Progress } from '../../types/domain';
import { clampXp } from './xp';

export interface RolloverInput {
  programStartDate: string;
  timezone: string;
  days: ProgramDay[];
  progress: Progress;
}

export interface RolloverResult {
  days: ProgramDay[];
  progress: Progress;
  changed: boolean;
  /** One entry per day boundary that was resolved, for analytics/debugging. */
  resolvedDayNumbers: number[];
}

/**
 * Resolves EVERY missed day boundary in a single pass (spec 3.3 + the
 * multi-day fix): if the user hasn't opened the app in 3 days, all 3
 * intervening days are individually marked missed/complete with correct
 * streak/XP effects, not just the single day that was last active.
 *
 * Self-idempotent by construction: the loop only advances while the active
 * day's day_number is behind the day_number implied by "today" in the user's
 * timezone. If rollover already ran for the current boundary, the active
 * day's number already matches and nothing changes.
 */
export function runRollover({ programStartDate, timezone, days, progress }: RolloverInput): RolloverResult {
  const targetDayNumber = expectedDayNumber(programStartDate, timezone);
  const dayMap = new Map(days.map((d) => [d.day_number, { ...d, tasks: d.tasks.map((t) => ({ ...t })) }]));

  let activeDay = [...dayMap.values()].find((d) => d.day_status === 'active') ?? null;
  let currentStreak = progress.current_streak;
  let bestStreak = progress.best_streak;
  let totalXp = progress.total_xp;
  const resolvedDayNumbers: number[] = [];

  while (activeDay && activeDay.day_number < targetDayNumber && activeDay.day_number <= PROGRAM_LENGTH_DAYS) {
    const resolvedTasks = activeDay.tasks.map((t) => (t.status === 'pending' ? { ...t, status: 'missed' as const } : t));
    const allComplete = resolvedTasks.every((t) => t.status === 'complete');

    if (allComplete) {
      currentStreak += 1;
      bestStreak = Math.max(bestStreak, currentStreak);
      activeDay.day_status = 'complete';
    } else {
      if (progress.difficulty_mode === 'hard') {
        const missedXp = resolvedTasks.filter((t) => t.status === 'missed').reduce((sum, t) => sum + t.xp_value, 0);
        totalXp = clampXp(totalXp - missedXp);
      }
      currentStreak = 0;
      activeDay.day_status = 'missed';
    }
    activeDay.tasks = resolvedTasks;
    dayMap.set(activeDay.day_number, activeDay);
    resolvedDayNumbers.push(activeDay.day_number);

    const nextDayNumber = activeDay.day_number + 1;
    const nextDay = dayMap.get(nextDayNumber);
    if (!nextDay) {
      activeDay = null; // Program has ended (past day 21) -- stop cleanly.
      break;
    }
    nextDay.day_status = 'active';
    dayMap.set(nextDayNumber, nextDay);
    activeDay = nextDay;
  }

  const updatedProgress: Progress = {
    ...progress,
    current_streak: currentStreak,
    best_streak: bestStreak,
    total_xp: totalXp,
  };

  return {
    days: [...dayMap.values()].sort((a, b) => a.day_number - b.day_number),
    progress: updatedProgress,
    changed: resolvedDayNumbers.length > 0,
    resolvedDayNumbers,
  };
}
