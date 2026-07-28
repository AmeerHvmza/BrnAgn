import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { MotiView } from 'moti';
import { Text } from '../../components/Text';
import { Button } from '../../components/Button';
import { fetchPoolAlternatives } from '../../lib/api';
import { CATEGORY_LABELS } from '../../constants/categories';
import { ProgramTask, TaskPoolItem } from '../../types/domain';
import { colors, radii, spacing } from '../../theme';

type SheetMode = 'choice' | 'pool' | 'custom';

interface TaskEditSheetProps {
  task: ProgramTask | null;
  onClose: () => void;
  onSwap: (replacement: TaskPoolItem) => void;
  onCustom: (description: string) => void;
}

/** Bottom-sheet-style editor for an upcoming day's task (spec 3.6 / 4.5). */
export function TaskEditSheet({ task, onClose, onSwap, onCustom }: TaskEditSheetProps) {
  const [mode, setMode] = useState<SheetMode>('choice');
  const [alternatives, setAlternatives] = useState<TaskPoolItem[]>([]);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [customText, setCustomText] = useState('');

  useEffect(() => {
    setMode('choice');
    setCustomText('');
    setAlternatives([]);
  }, [task?.task_id]);

  useEffect(() => {
    if (mode !== 'pool' || !task) return;
    setLoadingAlternatives(true);
    fetchPoolAlternatives(task.category, task.difficulty_tier, task.pool_task_id)
      .then(setAlternatives)
      .finally(() => setLoadingAlternatives(false));
  }, [mode, task]);

  const visible = task != null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <MotiView
        from={{ translateY: 300 }}
        animate={{ translateY: 0 }}
        transition={{ type: 'timing', duration: 220 }}
        style={styles.sheet}
      >
        {task && (
          <>
            <Text variant="caption" color={colors.textSecondary}>
              {CATEGORY_LABELS[task.category]} · editing
            </Text>
            <Text variant="body" style={styles.currentDescription}>
              {task.description}
            </Text>

            {mode === 'choice' && (
              <View style={styles.optionList}>
                <Button label="Choose another" variant="secondary" onPress={() => setMode('pool')} />
                <Button label="Write your own" variant="secondary" onPress={() => setMode('custom')} />
                <Button label="Cancel" variant="ghost" onPress={onClose} />
              </View>
            )}

            {mode === 'pool' && (
              <View style={styles.poolList}>
                {loadingAlternatives ? (
                  <ActivityIndicator color={colors.accent} />
                ) : alternatives.length === 0 ? (
                  <Text variant="caption" color={colors.textSecondary}>
                    No other {task.difficulty_tier} tasks seeded for this category yet.
                  </Text>
                ) : (
                  <ScrollView style={styles.poolScroll}>
                    {alternatives.map((alt) => (
                      <Pressable key={alt.id} style={styles.poolItem} onPress={() => onSwap(alt)}>
                        <Text variant="body">{alt.description}</Text>
                        <Text variant="caption" color={colors.textSecondary}>
                          +{alt.xp_value} XP
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
                <Button label="Back" variant="ghost" onPress={() => setMode('choice')} />
              </View>
            )}

            {mode === 'custom' && (
              <View style={styles.customBlock}>
                <TextInput
                  style={styles.textArea}
                  multiline
                  placeholder="Write your own task for this day"
                  placeholderTextColor={colors.textSecondary}
                  value={customText}
                  onChangeText={setCustomText}
                  autoFocus
                />
                <Button
                  label="Save custom task"
                  onPress={() => onCustom(customText)}
                  disabled={customText.trim().length === 0}
                />
                <Button label="Back" variant="ghost" onPress={() => setMode('choice')} />
              </View>
            )}
          </>
        )}
      </MotiView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.surfaceRaised,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    maxHeight: '75%',
  },
  currentDescription: { marginBottom: spacing.sm },
  optionList: { gap: spacing.sm },
  poolList: { gap: spacing.sm },
  poolScroll: { maxHeight: 260 },
  poolItem: {
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 2,
  },
  customBlock: { gap: spacing.sm },
  textArea: {
    minHeight: 90,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
  },
});
