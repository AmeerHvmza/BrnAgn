import React, { useEffect, useRef } from 'react';
import { AppState, AppStateStatus, ColorValue } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/stores/authStore';
import { useProgramStore } from '../../src/stores/programStore';
import { useProgressStore } from '../../src/stores/progressStore';
import { useNotificationStore } from '../../src/stores/notificationStore';

/**
 * Tab bar chrome constants, scoped to this file rather than the shared theme
 * tokens: this is a distinct, slightly-off-black charcoal treatment
 * specifically for the nav bar (per spec), not a change to the app's
 * overall stone/gold palette.
 */
const TAB_BAR_BG = '#111318';
const TAB_BAR_BORDER = 'rgba(255, 255, 255, 0.25)';
const TAB_INACTIVE = '#8A909D';
const TAB_ACTIVE = '#FFFFFF';

type FeatherIconName = React.ComponentProps<typeof Feather>['name'];

function TabIcon(name: FeatherIconName) {
  return ({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) => (
    <Feather
      name={name}
      size={size}
      color={color}
      style={
        focused
          ? { textShadowColor: TAB_ACTIVE, textShadowRadius: 8, textShadowOffset: { width: 0, height: 0 } }
          : undefined
      }
    />
  );
}

/**
 * Loads program state on mount and re-checks the midnight rollover boundary
 * every time the app returns to the foreground (spec 3.3: client-side check
 * on app foreground, no per-timezone cron needed for MVP).
 */
export default function AppLayout() {
  const insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
  const loadDays = useProgramStore((s) => s.loadDays);
  const runRolloverIfNeeded = useProgramStore((s) => s.runRolloverIfNeeded);
  const loadProgress = useProgressStore((s) => s.loadProgress);
  const loadAndSyncNotifications = useNotificationStore((s) => s.loadAndSync);
  const syncNotificationsForActiveDay = useNotificationStore((s) => s.syncForActiveDay);
  const appState = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    if (!session) return;
    const userId = session.user.id;

    const refresh = async () => {
      await loadProgress(userId);
      await loadDays(userId);
      await runRolloverIfNeeded(userId);
      // Notification content depends on the (possibly just-rolled-over) active
      // day's pending count, so this always runs after the two calls above.
      const activeDay = useProgramStore.getState().activeDay();
      await loadAndSyncNotifications(userId, activeDay);
    };
    refresh();

    const subscription = AppState.addEventListener('change', (next) => {
      if (appState.current.match(/inactive|background/) && next === 'active') {
        runRolloverIfNeeded(userId).then(() => {
          syncNotificationsForActiveDay(useProgramStore.getState().activeDay());
        });
      }
      appState.current = next;
    });
    return () => subscription.remove();
  }, [session, loadDays, loadProgress, runRolloverIfNeeded, loadAndSyncNotifications, syncNotificationsForActiveDay]);

  // expo-router only re-evaluates the root routing gate (app/index.tsx) when
  // you navigate to "/". Signing out from deep inside (app) changes `session`
  // in the store, but without this guard nothing tells the router to leave
  // this stack -- the screen just sits there showing stale data until the
  // next full app reload re-mounts the gate. Redirect immediately instead.
  if (!session) return <Redirect href="/(auth)/sign-in" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: TAB_ACTIVE,
        tabBarInactiveTintColor: TAB_INACTIVE,
        tabBarStyle: {
          // Docked (not absolutely-positioned/floating) so screen content
          // never needs manual bottom-padding to avoid being hidden behind
          // it -- the spec allows either a floating or a docked bar, and
          // docked avoids that whole class of overlap bug for free.
          backgroundColor: TAB_BAR_BG,
          borderTopWidth: 1,
          borderTopColor: TAB_BAR_BORDER,
          borderLeftWidth: 1,
          borderLeftColor: TAB_BAR_BORDER,
          borderRightWidth: 1,
          borderRightColor: TAB_BAR_BORDER,
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          height: 64 + insets.bottom,
          paddingTop: 10,
          paddingBottom: insets.bottom || 10,
        },
        tabBarItemStyle: { justifyContent: 'space-around' },
        tabBarLabelStyle: {
          fontFamily: 'CrimsonPro_600SemiBold',
          fontSize: 10,
          letterSpacing: 1.5,
          textTransform: 'uppercase',
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Quest', tabBarIcon: TabIcon('home') }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', tabBarIcon: TabIcon('bar-chart-2') }} />
      <Tabs.Screen name="mentor" options={{ title: 'Mentor', tabBarIcon: TabIcon('message-circle') }} />
      <Tabs.Screen name="editor" options={{ title: 'Edit', tabBarIcon: TabIcon('edit-3') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: TabIcon('settings') }} />
      {/* Not one of the 5 primary tabs -- reachable from a link inside Settings instead. */}
      <Tabs.Screen name="community" options={{ href: null }} />
    </Tabs>
  );
}
