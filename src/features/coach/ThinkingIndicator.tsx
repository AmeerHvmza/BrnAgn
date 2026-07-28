import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MotiView } from 'moti';
import { Text } from '../../components/Text';
import { colors, radii, spacing } from '../../theme';

/** Loading state while waiting for Kael's reply (spec 4) -- never a blank screen. */
export function ThinkingIndicator() {
  return (
    <View style={styles.row}>
      <View style={styles.bubble}>
        <Text variant="caption" color={colors.textSecondary} style={styles.label}>
          Kael the Wise is thinking
        </Text>
        <View style={styles.dots}>
          {[0, 1, 2].map((i) => (
            <MotiView
              key={i}
              style={styles.dot}
              from={{ opacity: 0.3, translateY: 0 }}
              animate={{ opacity: 1, translateY: -3 }}
              transition={{ type: 'timing', duration: 350, loop: true, repeatReverse: true, delay: i * 120 }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: spacing.sm },
  bubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  label: { fontStyle: 'italic' },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 4, height: 4, borderRadius: radii.pill, backgroundColor: colors.accent },
});
