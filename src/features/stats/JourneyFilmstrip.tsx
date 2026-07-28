import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { JOURNEY_STAGES, JourneyStage } from '../../constants/avatars';
import { colors, spacing } from '../../theme';

interface JourneyFilmstripProps {
  currentStage: JourneyStage;
}

/** The 4-stage character art progression: START -> LV1 -> LV2 -> LV3. */
export function JourneyFilmstrip({ currentStage }: JourneyFilmstripProps) {
  return (
    <View style={styles.row}>
      {JOURNEY_STAGES.map(({ stage, label, avatar }) => {
        const isCurrent = stage === currentStage;
        const isFuture = stage > currentStage;
        return (
          <View key={stage} style={styles.item}>
            <View style={[styles.frame, isCurrent && styles.frameCurrent]}>
              <Image
                source={avatar}
                style={[styles.image, isFuture && styles.imageFuture]}
                resizeMode="contain"
              />
            </View>
            <Text variant="caption" color={isCurrent ? colors.accent : colors.textSecondary} style={styles.label}>
              {label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  item: { flex: 1, alignItems: 'center' },
  frame: {
    width: '100%',
    aspectRatio: 0.75,
    borderWidth: 2,
    borderColor: colors.accentMuted,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  frameCurrent: { borderColor: colors.accent },
  image: { width: '100%', height: '100%' },
  imageFuture: { opacity: 0.35 },
  label: { marginTop: spacing.xs, opacity: 0.8 },
});
