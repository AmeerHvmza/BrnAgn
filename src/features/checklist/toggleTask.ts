import { ProgramDay, Progress } from '../../types/domain';
import { clampXp } from './xp';

export interface ToggleTaskResult {
  day: ProgramDay;
  progress: Progress;
}

/**
 * Tapping a task toggles pending<->complete only (never 'missed' -- only the
 * rollover job sets that). XP is applied live: added on complete, reversed on
 * un-complete within the same day (spec 3.3 / 3.4).
 */
export function toggleTaskCompletion(day: ProgramDay, taskId: string, progress: Progress): ToggleTaskResult {
  if (day.day_status !== 'active') {
    throw new Error('Only the active day is interactive; past and future days are read-only.');
  }

  let xpDelta = 0;
  const tasks = day.tasks.map((task) => {
    if (task.task_id !== taskId) return task;
    if (task.status === 'missed') return task; // Defensive: users cannot un-miss a task.

    if (task.status === 'pending') {
      xpDelta = task.xp_value;
      return { ...task, status: 'complete' as const };
    }
    xpDelta = -task.xp_value;
    return { ...task, status: 'pending' as const };
  });

  return {
    day: { ...day, tasks },
    progress: { ...progress, total_xp: clampXp(progress.total_xp + xpDelta) },
  };
}
