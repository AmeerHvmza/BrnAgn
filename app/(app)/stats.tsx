import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { DayGrid } from '../../src/features/stats/DayGrid';
import { CategoryBar } from '../../src/features/stats/CategoryBar';
import { DayDetailModal } from '../../src/features/stats/DayDetailModal';
import { JourneyFilmstrip } from '../../src/features/stats/JourneyFilmstrip';
import { computeCategoryStats } from '../../src/features/stats/computeCategoryStats';
import { useProgramStore } from '../../src/stores/programStore';
import { useProgressStore } from '../../src/stores/progressStore';
import { ProgramDay } from '../../src/types/domain';
import { journeyStageForDayNumber } from '../../src/constants/avatars';
import { colors, spacing } from '../../src/theme';

/** Progress & Stats screen (spec 3.7 / 4.4). */
export default function StatsScreen() {
  const days = useProgramStore((s) => s.days);
  const progress = useProgressStore((s) => s.progress);
  const [selectedDay, setSelectedDay] = useState<ProgramDay | null>(null);

  const categoryStats = computeCategoryStats(days);
  const activeDay = days.find((d) => d.day_status === 'active') ?? null;
  const currentStage = journeyStageForDayNumber(activeDay?.day_number ?? null);

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Text variant="display">Your Progress</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.streakRow}>
          <View style={[styles.streakBlock, styles.streakFrame]}>
            <Text variant="display">{progress?.current_streak ?? 0}</Text>
            <Text variant="caption" color={colors.textSecondary}>
              Current streak
            </Text>
          </View>
          <View style={[styles.streakBlock, styles.streakFrame]}>
            <Text variant="display">{progress?.best_streak ?? 0}</Text>
            <Text variant="caption" color={colors.textSecondary}>
              Best streak
            </Text>
          </View>
        </View>

        <Text variant="heading" style={styles.sectionTitle}>
          Your Journey
        </Text>
        <JourneyFilmstrip currentStage={currentStage} />

        <Text variant="heading" style={styles.sectionTitle}>
          21-Day Map
        </Text>
        <DayGrid days={days} onSelectDay={setSelectedDay} />

        <Text variant="heading" style={styles.sectionTitle}>
          By Category
        </Text>
        {categoryStats.map((stat) => (
          <CategoryBar key={stat.category} stat={stat} />
        ))}
      </ScrollView>

      <DayDetailModal day={selectedDay} onClose={() => setSelectedDay(null)} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  streakRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  streakBlock: { flex: 1, alignItems: 'center' },
  streakFrame: {
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: spacing.md,
  },
  sectionTitle: { marginBottom: spacing.sm, marginTop: spacing.sm },
});
