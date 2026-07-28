import React from 'react';
import { StyleSheet, View } from 'react-native';
import { MotiView } from 'moti';
import { Text } from '../../components/Text';
import { colors, radii, spacing } from '../../theme';

interface DayCompleteBannerProps {
  streak: number;
}

/** The payoff moment for finishing all of a day's tasks (spec 4.3). */
export function DayCompleteBanner({ streak }: DayCompleteBannerProps) {
  return (
    <MotiView
      from={{ opacity: 0, scale: 0.9, translateY: 12 }}
      animate={{ opacity: 1, scale: 1, translateY: 0 }}
      transition={{ type: 'spring', damping: 14 }}
      style={styles.banner}
    >
      <Text variant="heading">Day complete!</Text>
      <MotiView
        from={{ scale: 1 }}
        animate={{ scale: [1.3, 1] }}
        transition={{ type: 'timing', duration: 400, delay: 150 }}
      >
        <Text variant="display" color={colors.accent}>
          {streak} day streak
        </Text>
      </MotiView>
      <Text variant="caption" color={colors.textSecondary}>
        Come back tomorrow to keep it going.
      </Text>
    </MotiView>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.lg,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.accent,
    marginBottom: spacing.md,
  },
});
