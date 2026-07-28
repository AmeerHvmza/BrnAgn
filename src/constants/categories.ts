export const CATEGORIES = ['sleep', 'water', 'exercise', 'screen_time', 'mind', 'shower'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  sleep: 'Sleep',
  water: 'Water',
  exercise: 'Exercise',
  screen_time: 'Screen Time',
  mind: 'Mind',
  shower: 'Shower',
};

export const CATEGORY_ICONS: Record<Category, string> = {
  sleep: '🌙',
  water: '💧',
  exercise: '🏃',
  screen_time: '📵',
  mind: '🧠',
  shower: '🚿',
};

export const LEVELS = ['low', 'medium', 'high'] as const;
export type Level = (typeof LEVELS)[number];

export const TIERS = ['easy', 'medium', 'hard'] as const;
export type Tier = (typeof TIERS)[number];

export const DIFFICULTY_MODES = ['easy', 'hard'] as const;
export type DifficultyMode = (typeof DIFFICULTY_MODES)[number];

/** Standard XP value used for custom tasks, per spec 3.6 (medium tier's typical value). */
export const CUSTOM_TASK_XP_VALUE = 15;

export const TASKS_PER_DAY = 4;
export const PROGRAM_LENGTH_DAYS = 21;
export const MIN_CATEGORY_APPEARANCES = 2;

/** Tier band by day number (spec 3.2): days 1-7 easy, 8-14 medium, 15-21 hard. */
export function tierForDayNumber(dayNumber: number): Tier {
  if (dayNumber <= 7) return 'easy';
  if (dayNumber <= 14) return 'medium';
  return 'hard';
}
