import { runRollover } from '../rollover';
import { addDays, todayInTimezone } from '../../../lib/date';
import { ProgramDay, ProgramTask, Progress } from '../../../types/domain';

// All test dates are derived from the real "today" (UTC) rather than hardcoded
// literals, so these tests are never flaky against the actual system clock.
const TODAY = todayInTimezone('UTC');

function makeTask(overrides: Partial<ProgramTask> = {}): ProgramTask {
  return {
    task_id: overrides.task_id ?? Math.random().toString(36).slice(2),
    category: 'sleep',
    description: 'Test task',
    difficulty_tier: 'easy',
    xp_value: 10,
    source: 'pool',
    pool_task_id: 'pool-1',
    status: 'pending',
    ...overrides,
  };
}

function makeDay(day_number: number, day_status: ProgramDay['day_status'], tasks: ProgramTask[]): ProgramDay {
  return { id: `day-${day_number}`, user_id: 'user-1', day_number, tasks, day_status };
}

function makeProgress(overrides: Partial<Progress> = {}): Progress {
  return {
    user_id: 'user-1',
    current_streak: 3,
    best_streak: 5,
    total_xp: 100,
    level: 2,
    difficulty_mode: 'easy',
    ...overrides,
  };
}

// Build a 21-day program where day 1 is active with the given tasks, days 2-21 upcoming with placeholder tasks.
function buildDays(day1Tasks: ProgramTask[]): ProgramDay[] {
  const days: ProgramDay[] = [makeDay(1, 'active', day1Tasks)];
  for (let n = 2; n <= 21; n++) {
    days.push(makeDay(n, 'upcoming', [makeTask(), makeTask(), makeTask(), makeTask()]));
  }
  return days;
}

describe('runRollover', () => {
  it('does nothing if the active day matches today (no boundary crossed)', () => {
    const days = buildDays([makeTask({ status: 'complete' }), makeTask({ status: 'complete' })]);
    const progress = makeProgress();
    const result = runRollover({ programStartDate: TODAY, timezone: 'UTC', days, progress });
    expect(result.changed).toBe(false);
    expect(result.progress).toEqual(progress);
  });

  it('increments streak and best_streak when all of the active day tasks are complete', () => {
    const days = buildDays([makeTask({ status: 'complete' }), makeTask({ status: 'complete' })]);
    const progress = makeProgress({ current_streak: 3, best_streak: 3 });
    // programStartDate is 1 day before "today" (UTC), simulating one midnight boundary crossed.
    const result = runRollover({ programStartDate: addDays(TODAY, -1), timezone: 'UTC', days, progress });

    expect(result.changed).toBe(true);
    expect(result.progress.current_streak).toBe(4);
    expect(result.progress.best_streak).toBe(4);
    expect(result.days.find((d) => d.day_number === 1)?.day_status).toBe('complete');
    expect(result.days.find((d) => d.day_number === 2)?.day_status).toBe('active');
  });

  it('marks pending tasks as missed and resets streak to 0 when not all tasks complete (easy mode, no XP change)', () => {
    const days = buildDays([makeTask({ status: 'complete', xp_value: 10 }), makeTask({ status: 'pending', xp_value: 15 })]);
    const progress = makeProgress({ current_streak: 5, difficulty_mode: 'easy', total_xp: 100 });
    const result = runRollover({ programStartDate: addDays(TODAY, -1), timezone: 'UTC', days, progress });

    expect(result.progress.current_streak).toBe(0);
    expect(result.progress.total_xp).toBe(100); // easy mode: no XP deduction
    const day1 = result.days.find((d) => d.day_number === 1)!;
    expect(day1.day_status).toBe('missed');
    expect(day1.tasks.find((t) => t.xp_value === 15)?.status).toBe('missed');
  });

  it('deducts XP equal to the missed tasks in hard mode, floored at 0', () => {
    const days = buildDays([makeTask({ status: 'pending', xp_value: 40 }), makeTask({ status: 'pending', xp_value: 40 })]);
    const progress = makeProgress({ current_streak: 2, difficulty_mode: 'hard', total_xp: 50 });
    const result = runRollover({ programStartDate: addDays(TODAY, -1), timezone: 'UTC', days, progress });

    expect(result.progress.current_streak).toBe(0);
    // 50 - (40 + 40) would be negative -> floored at 0.
    expect(result.progress.total_xp).toBe(0);
  });

  it('resolves every skipped day boundary when the app has not been opened for multiple days', () => {
    const days = buildDays([makeTask({ status: 'complete' }), makeTask({ status: 'complete' })]);
    const progress = makeProgress({ current_streak: 0, best_streak: 0, difficulty_mode: 'easy' });
    // 3 midnight boundaries have passed since program_start_date.
    const result = runRollover({ programStartDate: addDays(TODAY, -3), timezone: 'UTC', days, progress });

    expect(result.resolvedDayNumbers).toEqual([1, 2, 3]);
    // Day 1 was fully complete -> streak 1. Days 2 and 3 (placeholder tasks, all pending) -> missed, streak resets to 0.
    expect(result.progress.current_streak).toBe(0);
    expect(result.days.find((d) => d.day_number === 1)?.day_status).toBe('complete');
    expect(result.days.find((d) => d.day_number === 2)?.day_status).toBe('missed');
    expect(result.days.find((d) => d.day_number === 3)?.day_status).toBe('missed');
    expect(result.days.find((d) => d.day_number === 4)?.day_status).toBe('active');
    // Every task on the skipped days was pending and must now be missed, never left stale as 'upcoming'.
    const day2 = result.days.find((d) => d.day_number === 2)!;
    expect(day2.tasks.every((t) => t.status === 'missed')).toBe(true);
  });

  it('is idempotent: running rollover twice in a row only applies effects once', () => {
    const days = buildDays([makeTask({ status: 'complete' }), makeTask({ status: 'complete' })]);
    const progress = makeProgress({ current_streak: 0, best_streak: 0 });
    const first = runRollover({ programStartDate: addDays(TODAY, -1), timezone: 'UTC', days, progress });
    const second = runRollover({
      programStartDate: addDays(TODAY, -1),
      timezone: 'UTC',
      days: first.days,
      progress: first.progress,
    });

    expect(first.changed).toBe(true);
    expect(second.changed).toBe(false);
    expect(second.progress).toEqual(first.progress);
  });

  it('stops cleanly at the end of the program without crashing past day 21', () => {
    const days: ProgramDay[] = [];
    for (let n = 1; n <= 21; n++) {
      days.push(makeDay(n, n === 21 ? 'active' : 'complete', [makeTask({ status: 'complete' }), makeTask({ status: 'complete' })]));
    }
    const progress = makeProgress({ current_streak: 20, best_streak: 20 });
    expect(() =>
      runRollover({ programStartDate: addDays(TODAY, -25), timezone: 'UTC', days, progress })
    ).not.toThrow();
  });
});
