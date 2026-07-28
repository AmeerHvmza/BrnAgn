import { Category, DifficultyMode, Level, Tier } from '../constants/categories';
import { DayStatus, ProgramTask } from './domain';

/** Hand-written mirror of supabase/migrations/0001_init.sql. Keep in sync manually. */
export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          display_name: string | null;
          community_handle: string;
          timezone: string;
          program_start_date: string | null;
          morning_notify_time: string;
          evening_notify_time: string;
          created_at: string;
        };
        Insert: {
          id: string;
          email: string;
          display_name?: string | null;
          community_handle: string;
          timezone: string;
          program_start_date?: string | null;
          morning_notify_time?: string;
          evening_notify_time?: string;
        };
        Update: Partial<Database['public']['Tables']['users']['Insert']>;
        Relationships: [];
      };
      profile_answers: {
        Row: {
          user_id: string;
          sleep_level: Level;
          water_level: Level;
          exercise_level: Level;
          screen_time_level: Level;
          mind_level: Level;
          shower_level: Level;
          goal_text: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['profile_answers']['Row'], 'created_at'>;
        Update: Partial<Database['public']['Tables']['profile_answers']['Insert']>;
        Relationships: [];
      };
      task_pool: {
        Row: {
          id: string;
          category: Category;
          description: string;
          difficulty_tier: Tier;
          xp_value: number;
        };
        Insert: Database['public']['Tables']['task_pool']['Row'];
        Update: Partial<Database['public']['Tables']['task_pool']['Row']>;
        Relationships: [];
      };
      program_days: {
        Row: {
          id: string;
          user_id: string;
          day_number: number;
          tasks: ProgramTask[];
          day_status: DayStatus;
        };
        Insert: Omit<Database['public']['Tables']['program_days']['Row'], 'id'> & { id?: string };
        Update: Partial<Database['public']['Tables']['program_days']['Row']>;
        Relationships: [];
      };
      progress: {
        Row: {
          user_id: string;
          current_streak: number;
          best_streak: number;
          total_xp: number;
          level: number;
          difficulty_mode: DifficultyMode;
          last_rollover_date: string | null;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['progress']['Row'], 'updated_at'>;
        Update: Partial<Database['public']['Tables']['progress']['Insert']>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          user_id: string;
          community_handle: string;
          content: string;
          created_at: string;
          reported: boolean;
        };
        Insert: Omit<Database['public']['Tables']['messages']['Row'], 'id' | 'created_at' | 'reported'>;
        Update: Partial<Database['public']['Tables']['messages']['Insert']>;
        Relationships: [];
      };
      coach_messages: {
        Row: {
          id: string;
          user_id: string;
          role: 'user' | 'assistant';
          content: string;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['coach_messages']['Row'], 'id' | 'created_at'> & {
          created_at?: string;
        };
        Update: Partial<Database['public']['Tables']['coach_messages']['Insert']>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      report_message: {
        Args: { message_id: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
