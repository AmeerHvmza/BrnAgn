import { swapPoolTask, setCustomTask } from '../editTask';
import { ProgramDay, ProgramTask } from '../../../types/domain';

function makeTask(overrides: Partial<ProgramTask> = {}): ProgramTask {
  return {
    task_id: 't1',
    category: 'sleep',
    description: 'Original task',
    difficulty_tier: 'easy',
    xp_value: 5,
    source: 'pool',
    pool_task_id: 'pool-1',
    status: 'pending',
    ...overrides,
  };
}

function makeDay(day_status: ProgramDay['day_status'], tasks: ProgramTask[] = [makeTask()]): ProgramDay {
  return { id: 'd1', user_id: 'user-1', day_number: 5, tasks, day_status };
}

describe('swapPoolTask', () => {
  const replacement = {
    id: 'pool-2',
    category: 'sleep' as const,
    description: 'Replacement task',
    difficulty_tier: 'easy' as const,
    xp_value: 8,
  };

  it('replaces the task, keeps source as pool, and updates pool_task_id', () => {
    const day = makeDay('upcoming');
    const result = swapPoolTask(day, 't1', replacement);
    expect(result.tasks[0]).toMatchObject({
      description: 'Replacement task',
      xp_value: 8,
      source: 'pool',
      pool_task_id: 'pool-2',
    });
  });

  it('throws when the day is active', () => {
    const day = makeDay('active');
    expect(() => swapPoolTask(day, 't1', replacement)).toThrow(/upcoming/);
  });

  it('throws when the day is complete', () => {
    const day = makeDay('complete');
    expect(() => swapPoolTask(day, 't1', replacement)).toThrow(/upcoming/);
  });

  it('throws when the day is missed', () => {
    const day = makeDay('missed');
    expect(() => swapPoolTask(day, 't1', replacement)).toThrow(/upcoming/);
  });
});

describe('setCustomTask', () => {
  it('sets source to custom, clears pool_task_id, and uses the standard custom XP value', () => {
    const day = makeDay('upcoming');
    const result = setCustomTask(day, 't1', 'My own task', 'medium');
    expect(result.tasks[0]).toMatchObject({
      description: 'My own task',
      source: 'custom',
      pool_task_id: null,
      difficulty_tier: 'medium',
    });
    expect(result.tasks[0].xp_value).toBeGreaterThan(0);
  });

  it('rejects an empty description', () => {
    const day = makeDay('upcoming');
    expect(() => setCustomTask(day, 't1', '   ', 'medium')).toThrow(/empty/);
  });

  it('throws when the day is not upcoming', () => {
    const day = makeDay('active');
    expect(() => setCustomTask(day, 't1', 'Anything', 'easy')).toThrow(/upcoming/);
  });
});
