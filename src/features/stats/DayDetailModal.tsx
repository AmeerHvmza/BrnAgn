import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { CATEGORY_ICONS } from '../../constants/categories';
import { ProgramDay, TaskStatus } from '../../types/domain';
import { colors, radii, spacing } from '../../theme';

interface DayDetailModalProps {
  day: ProgramDay | null;
  onClose: () => void;
}

/** Read-only popover for a tapped day cell (spec 3.7 / 4.4): tasks + final status. */
export function DayDetailModal({ day, onClose }: DayDetailModalProps) {
  return (
    <Modal visible={day != null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      {day && (
        <View style={styles.sheet}>
          <View style={styles.headerRow}>
            <Text variant="heading">Day {day.day_number}</Text>
            <Text variant="caption" color={statusColor(day.day_status)}>
              {statusLabel(day.day_status)}
            </Text>
          </View>
          {day.tasks.map((task) => (
            <View key={task.task_id} style={styles.taskRow}>
              <Text variant="body">
                {CATEGORY_ICONS[task.category]} {task.description}
              </Text>
              <Text variant="caption" color={taskStatusColor(task.status)}>
                {task.status}
              </Text>
            </View>
          ))}
          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text variant="caption" color={colors.accent}>
              Close
            </Text>
          </Pressable>
        </View>
      )}
    </Modal>
  );
}

function statusLabel(status: ProgramDay['day_status']): string {
  if (status === 'active') return 'Today';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function statusColor(status: ProgramDay['day_status']): string {
  switch (status) {
    case 'complete':
      return colors.success;
    case 'missed':
      return colors.danger;
    case 'active':
      return colors.accent;
    default:
      return colors.textSecondary;
  }
}

function taskStatusColor(status: TaskStatus): string {
  if (status === 'complete') return colors.success;
  if (status === 'missed') return colors.danger;
  return colors.textSecondary;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    top: '30%',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xs },
  taskRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  closeButton: { alignSelf: 'flex-end', marginTop: spacing.sm },
});
