import { CATEGORIES, Category, MIN_CATEGORY_APPEARANCES, PROGRAM_LENGTH_DAYS, TASKS_PER_DAY, Tier, tierForDayNumber } from '../../constants/categories';
import { CategoryLevels, ProgramTask, TaskPoolItem } from '../../types/domain';
import { generateId } from '../../lib/id';

export interface GenerateProgramInput {
  categoryLevels: CategoryLevels;
  taskPool: TaskPoolItem[];
}

export interface GeneratedDay {
  day_number: number;
  tasks: ProgramTask[];
  day_status: 'active' | 'upcoming';
}

export interface GenerateProgramResult {
  days: GeneratedDay[];
}

/** Small deterministic PRNG (mulberry32) so generation is reproducible/testable. */
function mulberry32(seed: number) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Builds a fixed-length "weighted pool" of categories: weak categories (level
 * === 'low') appear 3x, everything else appears once. Cycling through this
 * pool with a per-day rotating offset biases selection toward weak categories
 * while guaranteeing every category is present in the base rotation.
 */
function buildWeightedPool(categoryLevels: CategoryLevels): Category[] {
  const pool: Category[] = [];
  for (const category of CATEGORIES) {
    const weight = categoryLevels[category] === 'low' ? 3 : 1;
    for (let i = 0; i < weight; i++) pool.push(category);
  }
  return pool;
}

/** Deterministic shuffle so the rotation feels varied rather than a static repeating cycle. */
function seededShuffle<T>(items: T[], seed: number): T[] {
  const rand = mulberry32(seed);
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Picks 4 distinct categories for a given day by walking a rotating window over the shuffled pool. */
function pickCategoriesForDay(shuffledPool: Category[], dayNumber: number): Category[] {
  const picked: Category[] = [];
  const seen = new Set<Category>();
  let cursor = ((dayNumber - 1) * TASKS_PER_DAY) % shuffledPool.length;
  let guard = 0;
  while (picked.length < TASKS_PER_DAY && guard < shuffledPool.length * 3) {
    const candidate = shuffledPool[cursor % shuffledPool.length];
    if (!seen.has(candidate)) {
      seen.add(candidate);
      picked.push(candidate);
    }
    cursor++;
    guard++;
  }
  // Fallback (should be unreachable with 6 categories / 4 picks): fill from full category list.
  for (const category of CATEGORIES) {
    if (picked.length >= TASKS_PER_DAY) break;
    if (!seen.has(category)) {
      picked.push(category);
      seen.add(category);
    }
  }
  return picked;
}

/**
 * Ensures every category appears at least MIN_CATEGORY_APPEARANCES times
 * across the full schedule, regardless of how biased the questionnaire
 * answers were. This is a correctness backstop on top of the weighted
 * rotation above, not a replacement for it.
 */
function enforceMinimumCoverage(daySelections: Category[][]): Category[][] {
  const counts = new Map<Category, number>(CATEGORIES.map((c) => [c, 0]));
  for (const day of daySelections) for (const c of day) counts.set(c, (counts.get(c) ?? 0) + 1);

  const underCovered = CATEGORIES.filter((c) => (counts.get(c) ?? 0) < MIN_CATEGORY_APPEARANCES);
  if (underCovered.length === 0) return daySelections;

  const result = daySelections.map((d) => [...d]);
  for (const needed of underCovered) {
    while ((counts.get(needed) ?? 0) < MIN_CATEGORY_APPEARANCES) {
      // Find the day whose most-frequent-elsewhere category can be swapped out.
      let bestDay = -1;
      let bestCategoryToReplace: Category | null = null;
      let bestCount = -1;
      for (let d = 0; d < result.length; d++) {
        if (result[d].includes(needed)) continue;
        for (const c of result[d]) {
          const count = counts.get(c) ?? 0;
          if (count > MIN_CATEGORY_APPEARANCES && count > bestCount) {
            bestCount = count;
            bestDay = d;
            bestCategoryToReplace = c;
          }
        }
      }
      if (bestDay === -1 || !bestCategoryToReplace) break; // Should not happen with 21x4 slots / 6 categories.
      const idx = result[bestDay].indexOf(bestCategoryToReplace);
      result[bestDay][idx] = needed;
      counts.set(bestCategoryToReplace, (counts.get(bestCategoryToReplace) ?? 0) - 1);
      counts.set(needed, (counts.get(needed) ?? 0) + 1);
    }
  }
  return result;
}

function pickTaskFromPool(
  taskPool: TaskPoolItem[],
  category: Category,
  tier: Tier,
  rand: () => number,
  usedTaskIds: Set<string>
): TaskPoolItem {
  const tierChain: Tier[] = tier === 'hard' ? ['hard', 'medium', 'easy'] : tier === 'medium' ? ['medium', 'easy'] : ['easy'];

  for (const candidateTier of tierChain) {
    const candidates = taskPool.filter((t) => t.category === category && t.difficulty_tier === candidateTier);
    if (candidates.length === 0) continue;
    const unused = candidates.filter((t) => !usedTaskIds.has(t.id));
    const pickFrom = unused.length > 0 ? unused : candidates;
    const choice = pickFrom[Math.floor(rand() * pickFrom.length)];
    if (candidateTier !== tier) {
      console.warn(
        `[generateProgram] content-seeding gap: no '${tier}' tasks for category '${category}', fell back to '${candidateTier}'.`
      );
    }
    return choice;
  }

  throw new Error(
    `[generateProgram] task_pool has zero tasks for category '${category}' at any tier. Seed at least one task per category before generation can run.`
  );
}

export function generateProgram({ categoryLevels, taskPool }: GenerateProgramInput): GenerateProgramResult {
  const weightedPool = buildWeightedPool(categoryLevels);
  const shuffledPool = seededShuffle(weightedPool, 1337);

  const rawSelections: Category[][] = [];
  for (let dayNumber = 1; dayNumber <= PROGRAM_LENGTH_DAYS; dayNumber++) {
    rawSelections.push(pickCategoriesForDay(shuffledPool, dayNumber));
  }
  const daySelections = enforceMinimumCoverage(rawSelections);

  const usedTaskIds = new Set<string>();
  const days: GeneratedDay[] = daySelections.map((categoriesForDay, index) => {
    const dayNumber = index + 1;
    const tier = tierForDayNumber(dayNumber);
    const rand = mulberry32(dayNumber * 7919 + 13);

    const tasks: ProgramTask[] = categoriesForDay.map((category) => {
      const poolTask = pickTaskFromPool(taskPool, category, tier, rand, usedTaskIds);
      usedTaskIds.add(poolTask.id);
      return {
        task_id: generateId(),
        category,
        description: poolTask.description,
        difficulty_tier: poolTask.difficulty_tier,
        xp_value: poolTask.xp_value,
        source: 'pool',
        pool_task_id: poolTask.id,
        status: 'pending',
      };
    });

    return {
      day_number: dayNumber,
      tasks,
      day_status: dayNumber === 1 ? 'active' : 'upcoming',
    };
  });

  return { days };
}
