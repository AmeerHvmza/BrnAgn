/**
 * Pure context-building logic -- deliberately self-contained (no imports from
 * the app's src/ tree) even though the category list duplicates
 * src/constants/categories.ts. The Edge Function is deployed as its own
 * isolated bundle, and this project already duplicates the category/tier
 * enums once more in SQL check constraints (0001_init.sql), so one more
 * narrow, deliberate duplication here is consistent with the existing
 * precedent rather than a new risk -- it avoids coupling this function's
 * deploy path to the RN app's module graph.
 */

export const CATEGORIES = ['sleep', 'water', 'exercise', 'screen_time', 'mind', 'shower'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ProfileAnswersRow {
  sleep_level: string | null;
  water_level: string | null;
  exercise_level: string | null;
  screen_time_level: string | null;
  mind_level: string | null;
  shower_level: string | null;
  goal_text: string | null;
}

const CATEGORY_FIELD: Record<Category, keyof ProfileAnswersRow> = {
  sleep: 'sleep_level',
  water: 'water_level',
  exercise: 'exercise_level',
  screen_time: 'screen_time_level',
  mind: 'mind_level',
  shower: 'shower_level',
};

/** Categories the user rated 'low' at onboarding -- the generator's own "weak_categories" definition (spec 3.2). */
export function deriveWeakCategories(profileAnswers: ProfileAnswersRow | null): Category[] {
  if (!profileAnswers) return [];
  return CATEGORIES.filter((category) => profileAnswers[CATEGORY_FIELD[category]] === 'low');
}

export interface CoachContextInput {
  dayNumber: number | null;
  currentStreak: number;
  difficultyMode: string;
  goalText: string | null;
  profileAnswers: ProfileAnswersRow | null;
}

/**
 * A short, labeled context block (spec 2b): deliberately a parseable list,
 * not prose, so the model can reliably pick out individual facts.
 */
export function buildContextBlock(input: CoachContextInput): string {
  const weak = deriveWeakCategories(input.profileAnswers);
  const trimmedGoal = input.goalText?.trim();

  return [
    'USER CONTEXT',
    `- Current day: ${input.dayNumber != null ? `${input.dayNumber} of 21` : 'unknown (no active day found)'}`,
    `- Current streak: ${input.currentStreak} day${input.currentStreak === 1 ? '' : 's'}`,
    `- Difficulty mode: ${input.difficultyMode}`,
    `- Stated goal: ${trimmedGoal ? trimmedGoal : 'not provided'}`,
    `- Weakest categories: ${weak.length > 0 ? weak.join(', ') : 'none flagged'}`,
  ].join('\n');
}
