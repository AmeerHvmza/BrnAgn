import { toggleTaskCompletion } from '../toggleTask';
import { ProgramDay, ProgramTask, Progress } from '../../../types/domain';

function makeTask(overrides: Partial<ProgramTask> = {}): ProgramTask {
  return {
    task_id: 't1',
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

const progress: Progress = {
  user_id: 'user-1',
  current_streak: 0,
  best_streak: 0,
  total_xp: 50,
  level: 1,
  difficulty_mode: 'easy',
};

describe('toggleTaskCompletion', () => {
  it('adds XP and marks complete when toggling a pending task', () => {
    const day: ProgramDay = { id: 'd1', user_id: 'user-1', day_number: 1, day_status: 'active', tasks: [makeTask()] };
    const result = toggleTaskCompletion(day, 't1', progress);
    expect(result.day.tasks[0].status).toBe('complete');
    expect(result.progress.total_xp).toBe(60);
  });

  it('reverses the XP when un-checking a task completed earlier the same day', () => {
    const day: ProgramDay = {
      id: 'd1',
      user_id: 'user-1',
      day_number: 1,
      day_status: 'active',
      tasks: [makeTask({ status: 'complete' })],
    };
    const result = toggleTaskCompletion(day, 't1', { ...progress, total_xp: 60 });
    expect(result.day.tasks[0].status).toBe('pending');
    expect(result.progress.total_xp).toBe(50);
  });

  it('throws when attempting to toggle a task on a non-active day', () => {
    const day: ProgramDay = { id: 'd2', user_id: 'user-1', day_number: 2, day_status: 'upcoming', tasks: [makeTask()] };
    expect(() => toggleTaskCompletion(day, 't1', progress)).toThrow();
  });

  it('never lets a user directly set a missed task back to complete', () => {
    const day: ProgramDay = {
      id: 'd1',
      user_id: 'user-1',
      day_number: 1,
      day_status: 'active',
      tasks: [makeTask({ status: 'missed' })],
    };
    const result = toggleTaskCompletion(day, 't1', progress);
    expect(result.day.tasks[0].status).toBe('missed');
    expect(result.progress.total_xp).toBe(50);
  });
});
