import { create } from 'zustand';
import { fetchNotificationSettings, updateNotificationSettings } from '../lib/api';
import {
  requestNotificationPermissions,
  scheduleMorningNotification,
  scheduleOrSkipEveningNotification,
} from '../lib/notifications';
import { ProgramDay } from '../types/domain';

interface NotificationState {
  morningTime: string;
  eveningTime: string;
  loaded: boolean;
  permissionGranted: boolean;
  /** Loads stored times once per session and schedules both notifications. */
  loadAndSync: (userId: string, activeDay: ProgramDay | null) => Promise<void>;
  /** Re-schedules the evening notification for the current pending count -- call after any task toggle or rollover. */
  syncForActiveDay: (activeDay: ProgramDay | null) => Promise<void>;
  updateMorningTime: (userId: string, time: string) => Promise<void>;
  updateEveningTime: (userId: string, time: string, activeDay: ProgramDay | null) => Promise<void>;
  reset: () => void;
}

function pendingCountFor(day: ProgramDay | null): number {
  if (!day) return 0;
  return day.tasks.filter((t) => t.status === 'pending').length;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  morningTime: '09:00',
  eveningTime: '20:00',
  loaded: false,
  permissionGranted: false,
  loadAndSync: async (userId, activeDay) => {
    const granted = await requestNotificationPermissions().catch(() => false);
    set({ permissionGranted: granted });
    if (!granted) return;

    try {
      const settings = await fetchNotificationSettings(userId);
      set({
        morningTime: settings.morning_notify_time,
        eveningTime: settings.evening_notify_time,
        loaded: true,
      });
    } catch {
      set({ loaded: true }); // Fall back to defaults already in state.
    }

    const { morningTime, eveningTime } = get();
    await scheduleMorningNotification(morningTime);
    await scheduleOrSkipEveningNotification(eveningTime, pendingCountFor(activeDay));
  },
  syncForActiveDay: async (activeDay) => {
    const { permissionGranted, eveningTime } = get();
    if (!permissionGranted) return;
    await scheduleOrSkipEveningNotification(eveningTime, pendingCountFor(activeDay));
  },
  updateMorningTime: async (userId, time) => {
    set({ morningTime: time });
    await updateNotificationSettings(userId, { morning_notify_time: time });
    if (get().permissionGranted) await scheduleMorningNotification(time);
  },
  updateEveningTime: async (userId, time, activeDay) => {
    set({ eveningTime: time });
    await updateNotificationSettings(userId, { evening_notify_time: time });
    if (get().permissionGranted) await scheduleOrSkipEveningNotification(time, pendingCountFor(activeDay));
  },
  reset: () => set({ morningTime: '09:00', eveningTime: '20:00', loaded: false, permissionGranted: false }),
}));
