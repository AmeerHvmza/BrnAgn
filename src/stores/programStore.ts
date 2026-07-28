import { create } from 'zustand';
import { ProgramDay, TaskPoolItem } from '../types/domain';
import { Tier } from '../constants/categories';
import { fetchProgramDays, fetchUserTimezoneAndStart, persistDayUpdate, persistProgress } from '../lib/api';
import { cacheProgramDays, enqueueMutation, getCachedProgramDays } from '../lib/sqliteCache';
import { toggleTaskCompletion } from '../features/checklist/toggleTask';
import { runRollover } from '../features/checklist/rollover';
import { swapPoolTask, setCustomTask } from '../features/editor/editTask';
import { useProgressStore } from './progressStore';
import { useNotificationStore } from './notificationStore';

interface ProgramState {
  days: ProgramDay[];
  loading: boolean;
  loadDays: (userId: string) => Promise<void>;
  toggleTask: (userId: string, dayNumber: number, taskId: string) => Promise<void>;
  runRolloverIfNeeded: (userId: string) => Promise<boolean>;
  activeDay: () => ProgramDay | null;
  swapTask: (userId: string, dayNumber: number, taskId: string, replacement: TaskPoolItem) => Promise<void>;
  setCustomTaskDescription: (
    userId: string,
    dayNumber: number,
    taskId: string,
    description: string,
    dayTier: Tier
  ) => Promise<void>;
  /** Clears in-memory state on sign-out so a new session never briefly shows stale data. */
  reset: () => void;
}

// Module-level (not store state): guards against runRolloverIfNeeded being
// invoked twice concurrently -- e.g. the mount effect's initial check
// overlapping with an AppState foreground blip firing moments later. Without
// this, both calls would race each other's writes (cache + network) even
// though sqliteCache.ts now serializes the db side safely.
let inFlightRollover: Promise<boolean> | null = null;

export const useProgramStore = create<ProgramState>((set, get) => ({
  days: [],
  loading: false,
  loadDays: async (userId) => {
    set({ loading: true });
    try {
      const remote = await fetchProgramDays(userId);
      if (remote.length > 0) {
        set({ days: remote, loading: false });
        await cacheProgramDays(userId, remote);
        return;
      }
    } catch {
      // Offline or request failed -- fall through to cache.
    }
    const cached = await getCachedProgramDays(userId);
    set({ days: cached, loading: false });
  },
  activeDay: () => get().days.find((d) => d.day_status === 'active') ?? null,
  toggleTask: async (userId, dayNumber, taskId) => {
    const day = get().days.find((d) => d.day_number === dayNumber);
    const progress = useProgressStore.getState().progress;
    if (!day || !progress) return;

    const { day: updatedDay, progress: updatedProgress } = toggleTaskCompletion(day, taskId, progress);
    set({ days: get().days.map((d) => (d.day_number === dayNumber ? updatedDay : d)) });
    await cacheProgramDays(userId, [updatedDay]);
    await useProgressStore.getState().applyProgress(userId, updatedProgress);
    if (updatedDay.day_status === 'active') {
      useNotificationStore.getState().syncForActiveDay(updatedDay);
    }

    const toggledTask = updatedDay.tasks.find((t) => t.task_id === taskId);
    try {
      await persistDayUpdate(userId, updatedDay);
    } catch {
      await enqueueMutation(userId, {
        type: 'toggle_task',
        day_number: dayNumber,
        task_id: taskId,
        next_status: toggledTask?.status === 'complete' ? 'complete' : 'pending',
      });
    }
  },
  /** Returns true if one or more day boundaries were resolved. */
  runRolloverIfNeeded: async (userId) => {
    if (inFlightRollover) return inFlightRollover;
    const run = async () => {
      const progress = useProgressStore.getState().progress;
      const days = get().days;
      if (!progress || days.length === 0) return false;

      const { timezone, program_start_date } = await fetchUserTimezoneAndStart(userId);
      if (!program_start_date) return false;

      const result = runRollover({ programStartDate: program_start_date, timezone, days, progress });
      if (!result.changed) return false;

      set({ days: result.days });
      await cacheProgramDays(userId, result.days);
      await useProgressStore.getState().applyProgress(userId, result.progress);

      for (const dayNumber of result.resolvedDayNumbers) {
        const resolvedDay = result.days.find((d) => d.day_number === dayNumber);
        if (resolvedDay) await persistDayUpdate(userId, resolvedDay);
      }
      // Also push the day that was newly promoted to 'active' (day_status changed but not in resolvedDayNumbers).
      const newlyActive = result.days.find((d) => d.day_status === 'active');
      if (newlyActive) await persistDayUpdate(userId, newlyActive);
      await persistProgress(userId, result.progress);

      useNotificationStore.getState().syncForActiveDay(newlyActive ?? null);

      return true;
    };

    inFlightRollover = run().finally(() => {
      inFlightRollover = null;
    });
    return inFlightRollover;
  },
  swapTask: async (userId, dayNumber, taskId, replacement) => {
    const day = get().days.find((d) => d.day_number === dayNumber);
    if (!day) return;
    const updatedDay = swapPoolTask(day, taskId, replacement); // throws if day isn't 'upcoming'
    set({ days: get().days.map((d) => (d.day_number === dayNumber ? updatedDay : d)) });
    await cacheProgramDays(userId, [updatedDay]);
    await persistDayUpdate(userId, updatedDay);
  },
  setCustomTaskDescription: async (userId, dayNumber, taskId, description, dayTier) => {
    const day = get().days.find((d) => d.day_number === dayNumber);
    if (!day) return;
    const updatedDay = setCustomTask(day, taskId, description, dayTier); // throws if day isn't 'upcoming'
    set({ days: get().days.map((d) => (d.day_number === dayNumber ? updatedDay : d)) });
    await cacheProgramDays(userId, [updatedDay]);
    await persistDayUpdate(userId, updatedDay);
  },
  reset: () => set({ days: [], loading: false }),
}));
