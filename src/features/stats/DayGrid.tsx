import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { ProgramDay } from '../../types/domain';
import { colors, radii, spacing } from '../../theme';

interface DayGridProps {
  days: ProgramDay[];
  onSelectDay: (day: ProgramDay) => void;
}

const COLUMNS = 7;

/**
 * 21-cell grid, 7 columns x 3 rows mapping visually to the 3 weeks (spec 3.7):
 * grey = upcoming, filled accent = complete, muted red/orange = missed,
 * highlighted border = the current active day.
 */
export function DayGrid({ days, onSelectDay }: DayGridProps) {
  return (
    <View style={styles.grid}>
      {days.map((day) => {
        const isActive = day.day_status === 'active';
        return (
          <Pressable
            key={day.day_number}
            onPress={() => onSelectDay(day)}
            style={[
              styles.cell,
              { backgroundColor: cellColor(day.day_status) },
              isActive && styles.cellActive,
            ]}
          >
            <Text variant="caption" color={day.day_status === 'upcoming' ? colors.textSecondary : colors.textOnAccent}>
              {day.day_number}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function cellColor(status: ProgramDay['day_status']): string {
  switch (status) {
    case 'complete':
      return colors.dayComplete;
    case 'missed':
      return colors.dayMissed;
    case 'active':
      return colors.accentMuted;
    default:
      return colors.dayUpcoming;
  }
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  cell: {
    width: `${100 / COLUMNS - 2}%`,
    aspectRatio: 1,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  cellActive: {
    borderWidth: 2,
    borderColor: colors.dayActiveBorder,
  },
});
