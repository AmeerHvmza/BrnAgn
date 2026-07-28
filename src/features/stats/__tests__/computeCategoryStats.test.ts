import { computeCategoryStats } from '../computeCategoryStats';
import { ProgramDay, ProgramTask } from '../../../types/domain';
import { CATEGORIES } from '../../../constants/categories';

function buildTask(overrides: Partial<ProgramTask>): ProgramTask {
  return {
    task_id: overrides.task_id ?? Math.random().toString(36),
    category: 'sleep',
    description: 'task',
    difficulty_tier: 'easy',
    xp_value: 5,
    source: 'pool',
    pool_task_id: 'p1',
    status: 'pending',
    ...overrides,
  };
}

function buildDay(dayNumber: number, tasks: ProgramTask[]): ProgramDay {
  return {
    id: `d${dayNumber}`,
    user_id: 'u1',
    day_number: dayNumber,
    tasks,
    day_status: 'upcoming',
  };
}

describe('computeCategoryStats', () => {
  it('returns all 6 categories even when some have zero assignments', () => {
    const stats = computeCategoryStats([]);
    expect(stats).toHaveLength(CATEGORIES.length);
    expect(stats.every((s) => s.assigned === 0 && s.completed === 0 && s.ratio === 0)).toBe(true);
  });

  it('counts assigned tasks across all days regardless of day status, completed only when status is complete', () => {
    const days = [
      buildDay(1, [
        buildTask({ category: 'sleep', status: 'complete' }),
        buildTask({ category: 'water', status: 'missed' }),
      ]),
      buildDay(2, [
        buildTask({ category: 'sleep', status: 'pending' }),
        buildTask({ category: 'sleep', status: 'complete' }),
      ]),
    ];

    const stats = computeCategoryStats(days);
    const sleep = stats.find((s) => s.category === 'sleep')!;
    const water = stats.find((s) => s.category === 'water')!;

    expect(sleep.assigned).toBe(3);
    expect(sleep.completed).toBe(2);
    expect(sleep.ratio).toBeCloseTo(2 / 3);

    expect(water.assigned).toBe(1);
    expect(water.completed).toBe(0);
    expect(water.ratio).toBe(0);
  });

  it('never divides by zero for an unassigned category', () => {
    const days = [buildDay(1, [buildTask({ category: 'sleep', status: 'complete' })])];
    const stats = computeCategoryStats(days);
    const exercise = stats.find((s) => s.category === 'exercise')!;
    expect(exercise.assigned).toBe(0);
    expect(exercise.ratio).toBe(0);
  });
});
