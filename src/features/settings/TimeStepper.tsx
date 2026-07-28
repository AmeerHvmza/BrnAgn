import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { formatTime, parseTime } from '../../lib/notifications';
import { colors, radii, spacing } from '../../theme';

interface TimeStepperProps {
  label: string;
  value: string; // "HH:mm"
  onChange: (next: string) => void;
}

const STEP_MINUTES = 30;

/**
 * A dependency-free time picker (+/- 30 min steppers) instead of a native
 * date/time picker component, so this keeps working in plain Expo Go without
 * requiring a custom dev client build.
 */
export function TimeStepper({ label, value, onChange }: TimeStepperProps) {
  const { hour, minute } = parseTime(value);

  const shift = (deltaMinutes: number) => {
    const totalMinutes = (hour * 60 + minute + deltaMinutes + 24 * 60) % (24 * 60);
    onChange(formatTime(Math.floor(totalMinutes / 60), totalMinutes % 60));
  };

  return (
    <View style={styles.row}>
      <Text variant="body" style={styles.label}>
        {label}
      </Text>
      <View style={styles.controls}>
        <Pressable style={styles.button} onPress={() => shift(-STEP_MINUTES)} hitSlop={8}>
          <Text variant="body" color={colors.accent}>
            {'−'}
          </Text>
        </Pressable>
        <Text variant="body" style={styles.value}>
          {formatDisplay(hour, minute)}
        </Text>
        <Pressable style={styles.button} onPress={() => shift(STEP_MINUTES)} hitSlop={8}>
          <Text variant="body" color={colors.accent}>
            +
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

function formatDisplay(hour: number, minute: number): string {
  const period = hour < 12 ? 'AM' : 'PM';
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  return `${displayHour}:${String(minute).padStart(2, '0')} ${period}`;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.sm },
  label: { flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  button: {
    width: 32,
    height: 32,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { width: 84, textAlign: 'center' },
});
