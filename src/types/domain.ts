import { Category, DifficultyMode, Level, Tier } from '../constants/categories';

export type DayStatus = 'upcoming' | 'active' | 'complete' | 'missed';
export type TaskStatus = 'pending' | 'complete' | 'missed';
export type TaskSource = 'pool' | 'custom';

/** Task object structure inside program_days.tasks (jsonb array), per spec section 2. */
export interface ProgramTask {
  task_id: string;
  category: Category;
  description: string;
  difficulty_tier: Tier;
  xp_value: number;
  source: TaskSource;
  pool_task_id: string | null;
  status: TaskStatus;
}

export interface ProgramDay {
  id: string;
  user_id: string;
  day_number: number;
  tasks: ProgramTask[];
  day_status: DayStatus;
}

export interface ProfileAnswers {
  user_id: string;
  sleep_level: Level;
  water_level: Level;
  exercise_level: Level;
  screen_time_level: Level;
  mind_level: Level;
  shower_level: Level;
  goal_text: string;
}

export type CategoryLevels = Record<Category, Level>;

export interface Progress {
  user_id: string;
  current_streak: number;
  best_streak: number;
  total_xp: number;
  level: number;
  difficulty_mode: DifficultyMode;
  /** ISO date (yyyy-mm-dd) of the last day_number the rollover loop fully resolved, for idempotency. */
  last_rollover_date?: string | null;
}

export interface TaskPoolItem {
  id: string;
  category: Category;
  description: string;
  difficulty_tier: Tier;
  xp_value: number;
}

/** Single global community feed row (spec 2 / 3.9). */
export interface Message {
  id: string;
  user_id: string;
  community_handle: string;
  content: string;
  created_at: string;
  reported: boolean;
}

/** One turn in the Mentor (Kael) conversation, persisted so history survives across sessions. */
export interface CoachMessage {
  id: string;
  user_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}
