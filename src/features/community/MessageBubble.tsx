import React from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../../components/Text';
import { Message } from '../../types/domain';
import { colors, radii, spacing } from '../../theme';
import { formatRelativeTime } from './relativeTime';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  onReport: (messageId: string) => void;
}

/**
 * Chat-style bubble (spec 4.6): handle, content, relative timestamp.
 * Long-press reveals "Report" (spec 3.9) -- flags without hiding/deleting.
 */
export function MessageBubble({ message, isMine, onReport }: MessageBubbleProps) {
  const handleLongPress = () => {
    if (message.reported) return;
    Alert.alert('Report this message?', 'It will stay visible, but gets flagged for manual review.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', style: 'destructive', onPress: () => onReport(message.id) },
    ]);
  };

  return (
    <Pressable onLongPress={handleLongPress} style={styles.row}>
      <View style={[styles.bubble, isMine && styles.bubbleMine]}>
        <View style={styles.headerRow}>
          <Text variant="caption" color={isMine ? colors.textOnAccent : colors.accent} style={styles.handle}>
            {message.community_handle}
          </Text>
          <Text variant="caption" color={isMine ? colors.accentMuted : colors.textSecondary}>
            {formatRelativeTime(message.created_at)}
          </Text>
        </View>
        <Text variant="body" color={isMine ? colors.textOnAccent : colors.textPrimary}>
          {message.content}
        </Text>
        {message.reported && (
          <Text variant="caption" color={isMine ? colors.accentMuted : colors.textSecondary} style={styles.reportedTag}>
            Reported
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { marginBottom: spacing.sm },
  bubble: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: '90%',
    alignSelf: 'flex-start',
  },
  bubbleMine: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    alignSelf: 'flex-end',
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm, marginBottom: 2 },
  handle: { fontWeight: '700' },
  reportedTag: { marginTop: 2, fontStyle: 'italic' },
});
