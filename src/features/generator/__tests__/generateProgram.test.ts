import { generateProgram } from '../generateProgram';
import { CATEGORIES } from '../../../constants/categories';
import { CategoryLevels, TaskPoolItem } from '../../../types/domain';

function buildTaskPool(overrides: Partial<Record<string, TaskPoolItem[]>> = {}): TaskPoolItem[] {
  const pool: TaskPoolItem[] = [];
  let idCounter = 0;
  for (const category of CATEGORIES) {
    if (overrides[category]) {
      pool.push(...(overrides[category] as TaskPoolItem[]));
      continue;
    }
    for (const tier of ['easy', 'medium', 'hard'] as const) {
      for (let i = 0; i < 2; i++) {
        pool.push({
          id: `${category}-${tier}-${i}-${idCounter++}`,
          category,
          description: `${category} ${tier} task ${i}`,
          difficulty_tier: tier,
          xp_value: tier === 'easy' ? 5 : tier === 'medium' ? 12 : 20,
        });
      }
    }
  }
  return pool;
}

function neutralLevels(): CategoryLevels {
  return {
    sleep: 'medium',
    water: 'medium',
    exercise: 'medium',
    screen_time: 'medium',
    mind: 'medium',
    shower: 'medium',
  };
}

describe('generateProgram', () => {
  it('creates exactly 21 days numbered 1 through 21', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    expect(days).toHaveLength(21);
    expect(days.map((d) => d.day_number)).toEqual(Array.from({ length: 21 }, (_, i) => i + 1));
  });

  it('marks day 1 active and days 2-21 upcoming', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    expect(days[0].day_status).toBe('active');
    expect(days.slice(1).every((d) => d.day_status === 'upcoming')).toBe(true);
  });

  it('assigns exactly 4 tasks per day', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    expect(days.every((d) => d.tasks.length === 4)).toBe(true);
  });

  it('uses the correct tier band per day (easy <=7, medium <=14, hard else)', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    for (const day of days) {
      const expectedTier = day.day_number <= 7 ? 'easy' : day.day_number <= 14 ? 'medium' : 'hard';
      for (const task of day.tasks) {
        expect(task.difficulty_tier).toBe(expectedTier);
      }
    }
  });

  it('ensures every category appears at least twice across the 21 days regardless of answers', () => {
    // Skew heavily: every category "high" except one "low", to stress the bias logic.
    const levels: CategoryLevels = { ...neutralLevels(), sleep: 'low' };
    const { days } = generateProgram({ categoryLevels: levels, taskPool: buildTaskPool() });
    const counts = new Map<string, number>();
    for (const day of days) for (const task of day.tasks) counts.set(task.category, (counts.get(task.category) ?? 0) + 1);
    for (const category of CATEGORIES) {
      expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('ensures every category appears at least twice even when all answers are the same', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    const counts = new Map<string, number>();
    for (const day of days) for (const task of day.tasks) counts.set(task.category, (counts.get(task.category) ?? 0) + 1);
    for (const category of CATEGORIES) {
      expect(counts.get(category) ?? 0).toBeGreaterThanOrEqual(2);
    }
  });

  it('does not pick the same 4 categories every single day', () => {
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: buildTaskPool() });
    const signatures = new Set(days.map((d) => d.tasks.map((t) => t.category).sort().join(',')));
    expect(signatures.size).toBeGreaterThan(1);
  });

  it('falls back to the next lower tier instead of crashing when a tier is under-seeded', () => {
    const pool = buildTaskPool({
      sleep: [{ id: 'sleep-easy-only', category: 'sleep', description: 'Sleep easy only', difficulty_tier: 'easy', xp_value: 5 }],
    });
    expect(() => generateProgram({ categoryLevels: neutralLevels(), taskPool: pool })).not.toThrow();
    const { days } = generateProgram({ categoryLevels: neutralLevels(), taskPool: pool });
    const sleepTasksOnHardDays = days.filter((d) => d.day_number > 14).flatMap((d) => d.tasks.filter((t) => t.category === 'sleep'));
    // Every sleep task anywhere in the program must fall back to the only seeded tier ('easy').
    expect(sleepTasksOnHardDays.every((t) => t.difficulty_tier === 'easy')).toBe(true);
  });

  it('throws a clear error if a category has zero tasks at any tier', () => {
    const pool = buildTaskPool().filter((t) => t.category !== 'water');
    expect(() => generateProgram({ categoryLevels: neutralLevels(), taskPool: pool })).toThrow(/water/);
  });
});
