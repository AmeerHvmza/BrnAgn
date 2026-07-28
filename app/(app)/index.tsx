import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { MotiView } from 'moti';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { TaskCard } from '../../src/features/checklist/TaskCard';
import { DayCompleteBanner } from '../../src/features/checklist/DayCompleteBanner';
import { LevelUpToast } from '../../src/features/checklist/LevelUpToast';
import { AvatarHud } from '../../src/features/checklist/AvatarHud';
import { DayProgressBar } from '../../src/features/checklist/DayProgressBar';
import { useAuthStore } from '../../src/stores/authStore';
import { useProgramStore } from '../../src/stores/programStore';
import { useProgressStore } from '../../src/stores/progressStore';
import { PROGRAM_LENGTH_DAYS } from '../../src/constants/categories';
import { journeyStageForDayNumber } from '../../src/constants/avatars';
import { colors, spacing } from '../../src/theme';

export default function DailyChecklistScreen() {
  const session = useAuthStore((s) => s.session);
  const days = useProgramStore((s) => s.days);
  const loading = useProgramStore((s) => s.loading);
  const toggleTask = useProgramStore((s) => s.toggleTask);
  const progress = useProgressStore((s) => s.progress);

  const activeDay = days.find((d) => d.day_status === 'active') ?? null;
  const allTasksComplete = !!activeDay && activeDay.tasks.every((t) => t.status === 'complete');

  const [levelUpToShow, setLevelUpToShow] = useState<number | null>(null);
  const lastLevel = useRef<number | null>(null);

  useEffect(() => {
    if (progress == null) return;
    if (lastLevel.current !== null && progress.level > lastLevel.current) {
      setLevelUpToShow(progress.level);
    }
    lastLevel.current = progress.level;
  }, [progress?.level]);

  if (loading || !activeDay || !progress) {
    return (
      <ScreenContainer>
        <View style={styles.skeletonHeader} />
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.skeletonCard} />
        ))}
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer>
      <LevelUpToast level={levelUpToShow} onDismiss={() => setLevelUpToShow(null)} />

      <View style={styles.header}>
        <AvatarHud dayNumber={activeDay.day_number} currentStreak={progress.current_streak} />

        <View style={styles.banner}>
          <Text variant="display" style={styles.bannerLevel}>
            LEVEL {journeyStageForDayNumber(activeDay.day_number) || 1}
          </Text>
          <Text variant="caption" color={colors.textSecondary} style={styles.bannerSub}>
            DAY {activeDay.day_number} OF {PROGRAM_LENGTH_DAYS} &middot; {progress.total_xp} XP
          </Text>
        </View>

        <DayProgressBar days={days} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {allTasksComplete && <DayCompleteBanner streak={progress.current_streak} />}

        <Text variant="caption" color={colors.textSecondary} style={styles.sectionLabel}>
          TODAY'S QUESTS
        </Text>

        {activeDay.tasks.map((task) => (
          <MotiView
            key={task.task_id}
            from={{ opacity: 0, translateY: 8 }}
            animate={{ opacity: 1, translateY: 0 }}
            transition={{ type: 'timing', duration: 200 }}
          >
            <TaskCard
              task={task}
              interactive={session != null}
              onToggle={() => session && toggleTask(session.user.id, activeDay.day_number, task.task_id)}
            />
          </MotiView>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.md, marginBottom: spacing.sm },
  banner: {
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.accent,
    backgroundColor: colors.surfaceRaised,
    paddingVertical: spacing.md,
    marginBottom: spacing.md,
  },
  bannerLevel: { letterSpacing: 3 },
  bannerSub: { marginTop: spacing.xs, letterSpacing: 1 },
  sectionLabel: { opacity: 0.6, marginBottom: spacing.sm, marginTop: spacing.xs },
  scrollContent: { paddingBottom: spacing.xl },
  skeletonHeader: {
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  skeletonCard: {
    height: 76,
    borderRadius: 20,
    backgroundColor: colors.surface,
    marginBottom: spacing.sm,
  },
});
