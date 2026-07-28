import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Card } from '../../src/components/Card';
import { Text } from '../../src/components/Text';
import { TaskEditSheet } from '../../src/features/editor/TaskEditSheet';
import { useAuthStore } from '../../src/stores/authStore';
import { useProgramStore } from '../../src/stores/programStore';
import { CATEGORY_ICONS, tierForDayNumber } from '../../src/constants/categories';
import { ProgramTask, TaskPoolItem } from '../../src/types/domain';
import { colors, spacing } from '../../src/theme';

const WEEKS = [
  { label: 'Week 1', range: [1, 7] },
  { label: 'Week 2', range: [8, 14] },
  { label: 'Week 3', range: [15, 21] },
] as const;

export default function ProgramEditorScreen() {
  const session = useAuthStore((s) => s.session);
  const days = useProgramStore((s) => s.days);
  const swapTask = useProgramStore((s) => s.swapTask);
  const setCustomTaskDescription = useProgramStore((s) => s.setCustomTaskDescription);

  const [editing, setEditing] = useState<{ dayNumber: number; task: ProgramTask } | null>(null);

  const closeSheet = () => setEditing(null);

  const handleSwap = async (replacement: TaskPoolItem) => {
    if (!session || !editing) return;
    try {
      await swapTask(session.user.id, editing.dayNumber, editing.task.task_id, replacement);
      closeSheet();
    } catch (err) {
      Alert.alert('Could not swap task', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleCustom = async (description: string) => {
    if (!session || !editing) return;
    try {
      const dayTier = tierForDayNumber(editing.dayNumber);
      await setCustomTaskDescription(session.user.id, editing.dayNumber, editing.task.task_id, description, dayTier);
      closeSheet();
    } catch (err) {
      Alert.alert('Could not save custom task', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Text variant="display">Edit Your Program</Text>
        <Text variant="body" color={colors.textSecondary}>
          Only upcoming days can be changed. Today and past days are locked.
        </Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        {WEEKS.map((week) => (
          <View key={week.label} style={styles.weekBlock}>
            <Text variant="heading" style={styles.weekTitle}>
              {week.label}
            </Text>
            {days
              .filter((d) => d.day_number >= week.range[0] && d.day_number <= week.range[1])
              .map((day) => {
                const editable = day.day_status === 'upcoming';
                return (
                  <Card key={day.day_number} style={[styles.dayCard, !editable && styles.dayCardLocked]}>
                    <View style={styles.dayHeaderRow}>
                      <Text variant="body" style={styles.dayTitle}>
                        Day {day.day_number}
                      </Text>
                      <Text variant="caption" color={editable ? colors.accent : colors.textSecondary}>
                        {editable ? 'Editable' : day.day_status === 'active' ? 'Today · Locked' : 'Locked'}
                      </Text>
                    </View>
                    {day.tasks.map((task) => (
                      <Pressable
                        key={task.task_id}
                        disabled={!editable}
                        onPress={() => setEditing({ dayNumber: day.day_number, task })}
                        style={styles.taskRow}
                      >
                        <Text variant="caption" color={editable ? colors.textPrimary : colors.textSecondary}>
                          {CATEGORY_ICONS[task.category]} {task.description}
                        </Text>
                      </Pressable>
                    ))}
                  </Card>
                );
              })}
          </View>
        ))}
      </ScrollView>

      <TaskEditSheet task={editing?.task ?? null} onClose={closeSheet} onSwap={handleSwap} onCustom={handleCustom} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  weekBlock: { marginBottom: spacing.lg },
  weekTitle: { marginBottom: spacing.sm },
  dayCard: { marginBottom: spacing.sm, gap: 4, borderColor: colors.accent },
  dayCardLocked: { opacity: 0.55, borderColor: colors.border },
  dayHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  dayTitle: { fontWeight: '700' },
  taskRow: { paddingVertical: 4 },
});
