import { CATEGORIES, Category } from '../../constants/categories';
import { ProgramDay } from '../../types/domain';

export interface CategoryStat {
  category: Category;
  completed: number;
  assigned: number;
  ratio: number; // 0-1, 0 when nothing assigned yet
}

/**
 * Per-category breakdown (spec 3.7 / 4.4): completed vs. assigned task count
 * for that category across the full generated 21-day program. `assigned`
 * counts every task slot already generated for that category regardless of
 * day status (the program is generated in full at onboarding), `completed`
 * counts only tasks whose status is 'complete' so far -- this is what makes
 * the bars fill in live as tasks are completed, not just at day-end.
 */
export function computeCategoryStats(days: ProgramDay[]): CategoryStat[] {
  const assigned: Record<Category, number> = {
    sleep: 0,
    water: 0,
    exercise: 0,
    screen_time: 0,
    mind: 0,
    shower: 0,
  };
  const completed: Record<Category, number> = { ...assigned };

  for (const day of days) {
    for (const task of day.tasks) {
      assigned[task.category] += 1;
      if (task.status === 'complete') completed[task.category] += 1;
    }
  }

  return CATEGORIES.map((category) => ({
    category,
    completed: completed[category],
    assigned: assigned[category],
    ratio: assigned[category] === 0 ? 0 : completed[category] / assigned[category],
  }));
}
