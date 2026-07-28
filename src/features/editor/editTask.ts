import { CUSTOM_TASK_XP_VALUE, Tier } from '../../constants/categories';
import { ProgramDay, ProgramTask, TaskPoolItem } from '../../types/domain';

function assertEditable(day: ProgramDay) {
  if (day.day_status !== 'upcoming') {
    throw new Error('Only upcoming days can be edited -- not the active day (spec: no dodging today) or past days (history).');
  }
}

/** Pool swap (spec 3.6, path 1): source stays 'pool', pool_task_id updates to the newly chosen task. */
export function swapPoolTask(day: ProgramDay, taskId: string, replacement: TaskPoolItem): ProgramDay {
  assertEditable(day);
  const tasks: ProgramTask[] = day.tasks.map((task) => {
    if (task.task_id !== taskId) return task;
    return {
      ...task,
      description: replacement.description,
      difficulty_tier: replacement.difficulty_tier,
      xp_value: replacement.xp_value,
      source: 'pool',
      pool_task_id: replacement.id,
      // category is intentionally unchanged -- a swap stays within the same category/tier pool.
    };
  });
  return { ...day, tasks };
}

/**
 * Custom task (spec 3.6, path 2): source becomes 'custom', pool_task_id null,
 * xp_value defaults to the standard medium-tier value (a custom task has no
 * inherent difficulty), difficulty_tier is set to whatever tier the day
 * currently is.
 */
export function setCustomTask(day: ProgramDay, taskId: string, description: string, dayTier: Tier): ProgramDay {
  assertEditable(day);
  const trimmed = description.trim();
  if (trimmed.length === 0) throw new Error('Custom task description cannot be empty.');

  const tasks: ProgramTask[] = day.tasks.map((task) => {
    if (task.task_id !== taskId) return task;
    return {
      ...task,
      description: trimmed,
      difficulty_tier: dayTier,
      xp_value: CUSTOM_TASK_XP_VALUE,
      source: 'custom',
      pool_task_id: null,
    };
  });
  return { ...day, tasks };
}
