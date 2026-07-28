import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, radii, spacing } from '../theme';

interface ProgressDotsProps {
  total: number;
  current: number; // 0-indexed
}

/** Step-X-of-N indicator shown at the top of onboarding (spec 4.1). */
export function ProgressDots({ total, current }: ProgressDotsProps) {
  return (
    <View style={styles.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.dot,
            i === current ? styles.dotActive : i < current ? styles.dotDone : styles.dotPending,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  dot: { flex: 1, height: 4, borderRadius: radii.pill },
  dotPending: { backgroundColor: colors.border },
  dotDone: { backgroundColor: colors.accent },
  dotActive: { backgroundColor: colors.accent },
});
