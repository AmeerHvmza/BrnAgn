import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { TaskIcon } from '../../components/TaskIcon';
import { CATEGORY_LABELS } from '../../constants/categories';
import { categoryColors, colors, radii, spacing } from '../../theme';
import { CategoryStat } from './computeCategoryStats';

interface CategoryBarProps {
  stat: CategoryStat;
}

/** One horizontal bar per category (spec 3.7 / 4.4): completed / assigned so far. */
export function CategoryBar({ stat }: CategoryBarProps) {
  const fillColor = categoryColors[stat.category] ?? colors.accent;
  return (
    <View style={styles.row}>
      <View style={styles.labelGroup}>
        <View style={styles.iconWrap}>
          <TaskIcon category={stat.category} size={20} />
        </View>
        <Text variant="caption" style={styles.label}>
          {CATEGORY_LABELS[stat.category]}
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${stat.ratio * 100}%`, backgroundColor: fillColor }]} />
      </View>
      <Text variant="caption" color={colors.textSecondary} style={styles.count}>
        {stat.completed}/{stat.assigned}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  labelGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, width: 120 },
  iconWrap: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.accentMuted,
  },
  label: { flexShrink: 1 },
  track: {
    flex: 1,
    height: 10,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radii.pill },
  count: { width: 40, textAlign: 'right' },
});
