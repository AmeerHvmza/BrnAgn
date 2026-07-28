import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { CoachMessage } from '../../types/domain';
import { colors, radii, spacing } from '../../theme';

interface CoachBubbleProps {
  message: CoachMessage;
}

/**
 * Chat bubble for the Mentor screen. User messages are a plain right-aligned
 * card; Kael's messages are left-aligned with an accent-colored left border
 * so his voice is visually distinct at a glance, using only existing theme
 * tokens (no new colors introduced, per spec 4).
 */
export function CoachBubble({ message }: CoachBubbleProps) {
  const isKael = message.role === 'assistant';

  return (
    <View style={[styles.row, isKael ? styles.rowLeft : styles.rowRight]}>
      {isKael && (
        <View style={styles.avatar}>
          <Text variant="caption">🧭</Text>
        </View>
      )}
      <View style={[styles.bubble, isKael ? styles.bubbleKael : styles.bubbleUser]}>
        {isKael && (
          <Text variant="caption" color={colors.accent} style={styles.name}>
            Kael the Wise
          </Text>
        )}
        <Text variant="body" color={isKael ? colors.textPrimary : colors.textOnAccent}>
          {message.content}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: spacing.sm, alignItems: 'flex-end', gap: spacing.xs },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  bubbleKael: {
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.accent,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderTopColor: colors.border,
    borderRightColor: colors.border,
    borderBottomColor: colors.border,
  },
  bubbleUser: {
    backgroundColor: colors.accent,
    alignSelf: 'flex-end',
  },
  name: { fontWeight: '700', marginBottom: 2 },
});
