import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { MotiView } from 'moti';
import { Text } from '../../components/Text';
import { TaskIcon } from '../../components/TaskIcon';
import { ProgramTask } from '../../types/domain';
import { CATEGORY_LABELS } from '../../constants/categories';
import { colors, radii, spacing } from '../../theme';

interface TaskCardProps {
  task: ProgramTask;
  interactive: boolean;
  onToggle: () => void;
}

export function TaskCard({ task, interactive, onToggle }: TaskCardProps) {
  const isComplete = task.status === 'complete';
  const isMissed = task.status === 'missed';

  return (
    <Pressable onPress={interactive ? onToggle : undefined} disabled={!interactive}>
      <MotiView
        animate={{
          backgroundColor: isComplete ? colors.accentMuted : colors.surface,
          borderColor: isComplete ? colors.accent : isMissed ? colors.dayMissed : colors.border,
        }}
        transition={{ type: 'timing', duration: 200 }}
        style={styles.card}
      >
        <View style={styles.iconWrap}>
          <TaskIcon category={task.category} size={56} fit="cover" />
        </View>
        <View style={styles.body}>
          <Text variant="caption" color={colors.textSecondary}>
            {CATEGORY_LABELS[task.category]}
          </Text>
          <Text
            variant="body"
            style={isMissed ? styles.strikethrough : undefined}
            color={isMissed ? colors.textSecondary : colors.textPrimary}
          >
            {task.description}
          </Text>
        </View>
        <View style={styles.trailing}>
          <Text variant="caption" color={isComplete ? colors.accent : colors.textSecondary}>
            +{task.xp_value} XP
          </Text>
          <MotiView
            animate={{
              backgroundColor: isComplete ? colors.accent : 'transparent',
              borderColor: isMissed ? colors.dayMissed : colors.border,
            }}
            style={styles.checkCircle}
          >
            {isComplete && (
              <Text variant="caption" color={colors.textOnAccent}>
                ✓
              </Text>
            )}
            {isMissed && (
              <Text variant="caption" color={colors.dayMissed}>
                ✕
              </Text>
            )}
          </MotiView>
        </View>
      </MotiView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  iconWrap: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accentMuted,
    overflow: 'hidden',
  },
  body: { flex: 1, gap: 2, marginLeft: spacing.xs },
  trailing: { alignItems: 'flex-end', gap: spacing.xs },
  checkCircle: {
    width: 26,
    height: 26,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strikethrough: { textDecorationLine: 'line-through' },
});
