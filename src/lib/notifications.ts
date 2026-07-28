import type * as NotificationsModule from 'expo-notifications';
import { Platform } from 'react-native';
import { TASKS_PER_DAY } from '../constants/categories';

const MORNING_ID = 'life-reset-morning';
const EVENING_ID = 'life-reset-evening';

/**
 * `expo-notifications` throws unconditionally at *require* time on Android in
 * Expo Go on SDK 53+ (remote push support was dropped from Expo Go there,
 * and the module's own init code throws instead of just the push APIs). A
 * plain top-level `import` would take down the entire app bundle on that
 * runtime, well beyond just disabling notifications. Requiring it lazily
 * inside a try/catch means an unsupported runtime just gets no local
 * notifications instead of a crash, while a real dev client / iOS still
 * gets full functionality.
 */
let Notifications: typeof NotificationsModule | null = null;
let loadError: unknown = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Notifications = require('expo-notifications');
} catch (err) {
  loadError = err;
}

if (loadError) {
  console.warn(
    '[notifications] expo-notifications is unavailable in this runtime (likely Expo Go on Android, SDK 53+). ' +
      'Local reminders are disabled; everything else in the app is unaffected.',
    loadError
  );
}

/** "HH:mm" -> { hour, minute }, defensive against malformed stored values. */
export function parseTime(time: string): { hour: number; minute: number } {
  const [h, m] = time.split(':').map((n) => parseInt(n, 10));
  return {
    hour: Number.isFinite(h) ? Math.min(Math.max(h, 0), 23) : 9,
    minute: Number.isFinite(m) ? Math.min(Math.max(m, 0), 59) : 0,
  };
}

export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** Requests OS notification permission; returns whether it's granted. False if the module isn't available at all. */
export async function requestNotificationPermissions(): Promise<boolean> {
  if (!Notifications) return false;
  try {
    if (Platform.OS === 'android') {
      // Android 8+ requires a channel before a scheduled notification will show.
      await Notifications.setNotificationChannelAsync('default', {
        name: 'BrnAgn reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch (err) {
    console.warn('[notifications] permission request failed; treating as not granted.', err);
    return false;
  }
}

/**
 * Morning notification (spec 3.8): static-ish, always announces the fixed
 * daily task count rather than needing live pending-task content.
 */
export async function scheduleMorningNotification(time: string) {
  if (!Notifications) return;
  await Notifications.cancelScheduledNotificationAsync(MORNING_ID).catch(() => {});
  const { hour, minute } = parseTime(time);
  await Notifications.scheduleNotificationAsync({
    identifier: MORNING_ID,
    content: {
      title: 'BrnAgn',
      body: `Today's tasks are ready. ${TASKS_PER_DAY} to go.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour,
      minute,
      repeats: true,
    },
  });
}

/**
 * Evening notification (spec 3.8): dynamic pending-task count for the active
 * day. Suppressed entirely when the day is already fully complete -- since a
 * plain repeating local trigger can't recompute its own content at fire time,
 * the caller re-schedules this (same identifier, so it replaces the previous
 * one) whenever the active day's pending count changes: on toggle, rollover,
 * and app foreground. This mirrors the app's existing client-side-check
 * pattern (spec 3.3) rather than requiring background-fetch infrastructure.
 */
export async function scheduleOrSkipEveningNotification(time: string, pendingCount: number) {
  if (!Notifications) return;
  await Notifications.cancelScheduledNotificationAsync(EVENING_ID).catch(() => {});
  if (pendingCount <= 0) return;

  const { hour, minute } = parseTime(time);
  const taskWord = pendingCount === 1 ? 'task' : 'tasks';
  await Notifications.scheduleNotificationAsync({
    identifier: EVENING_ID,
    content: {
      title: 'BrnAgn',
      body: `${pendingCount} ${taskWord} left today, don't break your streak.`,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
      hour,
      minute,
      repeats: true,
    },
  });
}

/** Called on sign-out so a signed-out device never keeps buzzing for the previous account. */
export async function cancelAllLifeResetNotifications() {
  if (!Notifications) return;
  await Notifications.cancelScheduledNotificationAsync(MORNING_ID).catch(() => {});
  await Notifications.cancelScheduledNotificationAsync(EVENING_ID).catch(() => {});
}

export const notificationsSupportedOnPlatform = Platform.OS === 'ios' || Platform.OS === 'android';
