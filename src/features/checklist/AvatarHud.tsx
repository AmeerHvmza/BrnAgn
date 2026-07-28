import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { avatarForDayNumber, journeyStageForDayNumber } from '../../constants/avatars';
import { colors, radii, spacing } from '../../theme';

interface AvatarHudProps {
  dayNumber: number;
  currentStreak: number;
}

/** HUD row: character art (progresses with the day's tier band) + streak counter. */
export function AvatarHud({ dayNumber, currentStreak }: AvatarHudProps) {
  const stage = journeyStageForDayNumber(dayNumber);

  return (
    <View style={styles.row}>
      <View style={styles.avatarWrap}>
        <View style={styles.avatarFrame}>
          <Image source={avatarForDayNumber(dayNumber)} style={styles.avatarImage} resizeMode="contain" />
        </View>
        <View style={styles.levelBadge}>
          <Text variant="caption" color={colors.textOnAccent} style={styles.levelBadgeText}>
            LV {stage || 1}
          </Text>
        </View>
      </View>
      <View style={styles.streakFrame}>
        <Text variant="display" style={styles.streakNum}>
          {currentStreak}
        </Text>
        <Text variant="caption" color={colors.textSecondary} style={styles.streakLabel}>
          DAY STREAK
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: spacing.md },
  avatarWrap: { width: 72, height: 92 },
  avatarFrame: {
    width: 72,
    height: 92,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  levelBadge: {
    position: 'absolute',
    bottom: -7,
    left: '50%',
    transform: [{ translateX: -18 }],
    backgroundColor: colors.accent,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  levelBadgeText: { fontSize: 9 },
  streakFrame: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.surface,
  },
  streakNum: { color: colors.success, fontSize: 20 },
  streakLabel: { opacity: 0.7 },
});
