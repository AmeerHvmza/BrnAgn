import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { CoachBubble } from '../../src/features/coach/CoachBubble';
import { ThinkingIndicator } from '../../src/features/coach/ThinkingIndicator';
import { useAuthStore } from '../../src/stores/authStore';
import { useCoachStore } from '../../src/stores/coachStore';
import { CoachMessage } from '../../src/types/domain';
import { colors, radii, spacing } from '../../src/theme';

/** Mentor (Kael) chat screen -- additive feature, Groq-powered via the coach-chat Edge Function. */
export default function MentorScreen() {
  const session = useAuthStore((s) => s.session);
  const messages = useCoachStore((s) => s.messages);
  const loading = useCoachStore((s) => s.loading);
  const sending = useCoachStore((s) => s.sending);
  const loadHistory = useCoachStore((s) => s.loadHistory);
  const send = useCoachStore((s) => s.send);

  const [text, setText] = useState('');
  const listRef = useRef<FlatList<CoachMessage>>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (userId) loadHistory(userId);
  }, [userId, loadHistory]);

  useEffect(() => {
    if (messages.length > 0 || sending) listRef.current?.scrollToEnd({ animated: true });
  }, [messages.length, sending]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setText('');
    send(trimmed);
  };

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Text variant="display">Kael the Wise</Text>
        <Text variant="caption" color={colors.textSecondary}>
          Your mentor knows your quest -- your day, streak, and goal.
        </Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={12}
      >
        {!loading && messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Text variant="body" color={colors.textSecondary} style={styles.emptyText}>
              This is the start of your conversation with Kael the Wise. Tell him what you're up against today.
            </Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => <CoachBubble message={item} />}
            ListFooterComponent={sending ? <ThinkingIndicator /> : null}
          />
        )}

        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Ask Kael the Wise anything..."
            placeholderTextColor={colors.textSecondary}
            multiline
            editable={!sending}
          />
          <Pressable
            style={[styles.sendButton, (!text.trim() || sending) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!text.trim() || sending}
          >
            <Text variant="caption" color={colors.textOnAccent} style={styles.sendLabel}>
              Send
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  flex: { flex: 1 },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xl },
  emptyText: { textAlign: 'center' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    backgroundColor: colors.background,
  },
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
});
