import { create } from 'zustand';
import { Progress } from '../types/domain';
import { computeLevel } from '../features/checklist/xp';
import { fetchProgress, persistProgress } from '../lib/api';
import { cacheProgress, getCachedProgress } from '../lib/sqliteCache';

interface ProgressState {
  progress: Progress | null;
  loading: boolean;
  loadProgress: (userId: string) => Promise<void>;
  /** Applies a progress patch, persists it, and mirrors it into the offline cache. */
  applyProgress: (userId: string, next: Progress) => Promise<void>;
  /** Clears in-memory state on sign-out so a new session never briefly shows stale data. */
  reset: () => void;
}

export const useProgressStore = create<ProgressState>((set) => ({
  progress: null,
  loading: false,
  loadProgress: async (userId) => {
    set({ loading: true });
    try {
      const remote = await fetchProgress(userId);
      if (remote) {
        const withLevel = { ...remote, level: computeLevel(remote.total_xp) };
        set({ progress: withLevel, loading: false });
        await cacheProgress(userId, withLevel);
        return;
      }
    } catch {
      // Offline or request failed -- fall through to cache.
    }
    const cached = await getCachedProgress(userId);
    set({ progress: cached, loading: false });
  },
  applyProgress: async (userId, next) => {
    const withLevel = { ...next, level: computeLevel(next.total_xp) };
    set({ progress: withLevel });
    await cacheProgress(userId, withLevel);
    try {
      await persistProgress(userId, withLevel);
    } catch {
      // Will be reconciled on next successful loadProgress; the local optimistic
      // value plus cache mirror is the correct behavior for offline use (spec 3b).
    }
  },
  reset: () => set({ progress: null, loading: false }),
}));
