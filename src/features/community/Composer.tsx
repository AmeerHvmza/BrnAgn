import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';
import { colors, radii, spacing } from '../../theme';
import { MESSAGE_MAX_LENGTH } from '../../stores/communityStore';

interface ComposerProps {
  posting: boolean;
  cooldownUntil: number | null;
  onSend: (content: string) => void;
}

/** Fixed bottom composer (spec 3.9 / 4.6): 500-char cap with a live counter, 10s post-send cooldown. */
export function Composer({ posting, cooldownUntil, onSend }: ComposerProps) {
  const [text, setText] = useState('');
  const [cooldownSecondsLeft, setCooldownSecondsLeft] = useState(0);

  useEffect(() => {
    if (!cooldownUntil) {
      setCooldownSecondsLeft(0);
      return;
    }
    const tick = () => setCooldownSecondsLeft(Math.max(0, Math.ceil((cooldownUntil - Date.now()) / 1000)));
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [cooldownUntil]);

  const trimmedLength = text.trim().length;
  const overLimit = text.length > MESSAGE_MAX_LENGTH;
  const onCooldown = cooldownSecondsLeft > 0;
  const canSend = trimmedLength > 0 && !overLimit && !onCooldown && !posting;

  const handleSend = () => {
    if (!canSend) return;
    onSend(text);
    setText('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          placeholder="Share how today's going..."
          placeholderTextColor={colors.textSecondary}
          multiline
        />
        <Pressable
          style={[styles.sendButton, !canSend && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!canSend}
        >
          <Text variant="caption" color={colors.textOnAccent} style={styles.sendLabel}>
            {onCooldown ? `${cooldownSecondsLeft}s` : 'Send'}
          </Text>
        </Pressable>
      </View>
      <Text variant="caption" color={overLimit ? colors.danger : colors.textSecondary} style={styles.counter}>
        {text.length}/{MESSAGE_MAX_LENGTH}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    backgroundColor: colors.background,
    gap: spacing.xs,
  },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  sendButton: {
    height: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: { opacity: 0.4 },
  sendLabel: { fontWeight: '700' },
  counter: { alignSelf: 'flex-end' },
});
