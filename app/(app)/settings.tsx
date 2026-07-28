import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Card } from '../../src/components/Card';
import { Text } from '../../src/components/Text';
import { Button } from '../../src/components/Button';
import { TimeStepper } from '../../src/features/settings/TimeStepper';
import { useAuthStore } from '../../src/stores/authStore';
import { useProgramStore } from '../../src/stores/programStore';
import { useProgressStore } from '../../src/stores/progressStore';
import { useNotificationStore } from '../../src/stores/notificationStore';
import { colors, spacing } from '../../src/theme';

/** Settings screen (spec 4.7): notification times, account/logout, read-only difficulty mode. */
export default function SettingsScreen() {
  const session = useAuthStore((s) => s.session);
  const signOut = useAuthStore((s) => s.signOut);
  const activeDay = useProgramStore((s) => s.activeDay());
  const progress = useProgressStore((s) => s.progress);

  const morningTime = useNotificationStore((s) => s.morningTime);
  const eveningTime = useNotificationStore((s) => s.eveningTime);
  const permissionGranted = useNotificationStore((s) => s.permissionGranted);
  const updateMorningTime = useNotificationStore((s) => s.updateMorningTime);
  const updateEveningTime = useNotificationStore((s) => s.updateEveningTime);

  const userId = session?.user.id;

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Text variant="display">Settings</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text variant="heading" style={styles.sectionTitle}>
          Notifications
        </Text>
        <Card style={styles.card}>
          {!permissionGranted && (
            <Text variant="caption" color={colors.textSecondary} style={styles.permissionNote}>
              Notifications are off at the OS level, so times are saved but won't fire until you allow them.
            </Text>
          )}
          <TimeStepper
            label="Morning reminder"
            value={morningTime}
            onChange={(next) => userId && updateMorningTime(userId, next)}
          />
          <View style={styles.divider} />
          <TimeStepper
            label="Evening reminder"
            value={eveningTime}
            onChange={(next) => userId && updateEveningTime(userId, next, activeDay)}
          />
        </Card>

        <Text variant="heading" style={styles.sectionTitle}>
          Account
        </Text>
        <Card style={styles.card}>
          <Text variant="body" color={colors.textSecondary}>
            {session?.user.email}
          </Text>
          <Button label="Sign out" variant="secondary" onPress={signOut} style={styles.signOutButton} />
        </Card>

        <Text variant="heading" style={styles.sectionTitle}>
          Community
        </Text>
        <Card style={styles.card}>
          <Pressable onPress={() => router.push('/(app)/community')} style={styles.communityRow}>
            <Text variant="body" color={colors.textPrimary}>
              Open the Community channel
            </Text>
            <Text variant="body" color={colors.accent}>
              {'›'}
            </Text>
          </Pressable>
        </Card>

        <Text variant="heading" style={styles.sectionTitle}>
          Difficulty mode
        </Text>
        <Card style={styles.card}>
          <Text variant="body" style={styles.difficultyValue}>
            {progress?.difficulty_mode === 'hard' ? 'Hard' : 'Easy'}
          </Text>
          <Text variant="caption" color={colors.textSecondary}>
            Locked for the rest of your 21 days -- switching mid-program would let you dodge a missed-day penalty you
            already signed up for.
          </Text>
        </Card>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  sectionTitle: { marginBottom: spacing.sm, marginTop: spacing.sm },
  card: { marginBottom: spacing.lg, gap: spacing.xs },
  permissionNote: { marginBottom: spacing.xs },
  divider: { height: 1, backgroundColor: colors.border },
  communityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  signOutButton: { marginTop: spacing.sm },
  difficultyValue: { fontWeight: '700', marginBottom: 2 },
});
