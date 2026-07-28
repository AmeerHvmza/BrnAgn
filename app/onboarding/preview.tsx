import React from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Card } from '../../src/components/Card';
import { Text } from '../../src/components/Text';
import { Button } from '../../src/components/Button';
import { useProgramStore } from '../../src/stores/programStore';
import { CATEGORY_ICONS } from '../../src/constants/categories';
import { AVATAR_LEVEL_1, AVATAR_LEVEL_2, AVATAR_LEVEL_3 } from '../../src/constants/avatars';
import { colors, spacing } from '../../src/theme';

const WEEKS = [
  { label: 'LEVEL 1 · DAYS 1-7', range: [1, 7], avatar: AVATAR_LEVEL_1 },
  { label: 'LEVEL 2 · DAYS 8-14', range: [8, 14], avatar: AVATAR_LEVEL_2 },
  { label: 'LEVEL 3 · DAYS 15-21', range: [15, 21], avatar: AVATAR_LEVEL_3 },
] as const;

export default function ProgramPreviewScreen() {
  const days = useProgramStore((s) => s.days);

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Text variant="display">Your 21 Days</Text>
        <Text variant="body" color={colors.textSecondary}>
          Read-only for now — you can swap or customize tasks on upcoming days once you start.
        </Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {WEEKS.map((week) => (
          <View key={week.label} style={styles.weekBlock}>
            <View style={styles.weekHead}>
              <View style={styles.weekThumb}>
                <Image source={week.avatar} style={styles.weekThumbImage} resizeMode="contain" />
              </View>
              <Text variant="heading" style={styles.weekTitle}>
                {week.label}
              </Text>
            </View>
            {days
              .filter((d) => d.day_number >= week.range[0] && d.day_number <= week.range[1])
              .map((day) => (
                <Card key={day.day_number} style={styles.dayCard}>
                  <Text variant="body" style={styles.dayTitle}>
                    Day {day.day_number}
                  </Text>
                  {day.tasks.map((task) => (
                    <Text key={task.task_id} variant="caption" color={colors.textSecondary}>
                      {CATEGORY_ICONS[task.category]} {task.description}
                    </Text>
                  ))}
                </Card>
              ))}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Button label="Begin Your Quest" onPress={() => router.replace('/(app)')} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  weekBlock: { marginBottom: spacing.lg },
  weekHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  weekThumb: { width: 34, height: 44, borderWidth: 2, borderColor: colors.accent, overflow: 'hidden' },
  weekThumbImage: { width: '100%', height: '100%' },
  weekTitle: { flexShrink: 1 },
  dayCard: { marginBottom: spacing.sm, gap: 4 },
  dayTitle: { fontWeight: '700', marginBottom: 4 },
  footer: {
    padding: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
});
