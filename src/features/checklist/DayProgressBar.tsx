import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { ProgramDay } from '../../types/domain';
import { colors, spacing } from '../../theme';

interface DayProgressBarProps {
  days: ProgramDay[];
}

const BANDS: { start: number; end: number; label: string }[] = [
  { start: 1, end: 7, label: 'LEVEL 1' },
  { start: 8, end: 14, label: 'LEVEL 2' },
  { start: 15, end: 21, label: 'LEVEL 3' },
];

/** 21-day bar grouped into 3 bands of 7, one segment per day, to visualize the tier/level structure. */
export function DayProgressBar({ days }: DayProgressBarProps) {
  const byDayNumber = new Map(days.map((d) => [d.day_number, d]));

  return (
    <View>
      <View style={styles.barRow}>
        {BANDS.map((band) => (
          <View key={band.label} style={styles.band}>
            {Array.from({ length: band.end - band.start + 1 }, (_, i) => {
              const dayNumber = band.start + i;
              const day = byDayNumber.get(dayNumber);
              const isComplete = day?.day_status === 'complete';
              const isActive = day?.day_status === 'active';
              const isMissed = day?.day_status === 'missed';
              return (
                <View
                  key={dayNumber}
                  style={[
                    styles.segment,
                    isComplete && styles.segmentComplete,
                    isActive && styles.segmentActive,
                    isMissed && styles.segmentMissed,
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>
      <View style={styles.labelRow}>
        {BANDS.map((band) => (
          <Text key={band.label} variant="caption" color={colors.textSecondary} style={styles.bandLabel}>
            {band.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  barRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xs },
  band: { flex: 1, flexDirection: 'row', gap: 2 },
  segment: { flex: 1, height: 8, backgroundColor: colors.dayUpcoming },
  segmentComplete: { backgroundColor: colors.dayComplete },
  segmentActive: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.accent },
  segmentMissed: { backgroundColor: colors.dayMissed },
  labelRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  bandLabel: { flex: 1, textAlign: 'center', opacity: 0.6 },
});
