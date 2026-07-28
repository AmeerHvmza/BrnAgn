import React, { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { MessageBubble } from '../../src/features/community/MessageBubble';
import { Composer } from '../../src/features/community/Composer';
import { useAuthStore } from '../../src/stores/authStore';
import { useCommunityStore } from '../../src/stores/communityStore';
import { Message } from '../../src/types/domain';
import { colors, spacing } from '../../src/theme';

/** Community channel (spec 3.9 / 4.6): single global feed, Realtime, anonymous handles. */
export default function CommunityScreen() {
  const session = useAuthStore((s) => s.session);
  const messages = useCommunityStore((s) => s.messages);
  const loading = useCommunityStore((s) => s.loading);
  const posting = useCommunityStore((s) => s.posting);
  const cooldownUntil = useCommunityStore((s) => s.cooldownUntil);
  const connect = useCommunityStore((s) => s.connect);
  const disconnect = useCommunityStore((s) => s.disconnect);
  const refresh = useCommunityStore((s) => s.refresh);
  const send = useCommunityStore((s) => s.send);
  const report = useCommunityStore((s) => s.report);

  const [refreshing, setRefreshing] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    connect(userId);
    return () => disconnect();
  }, [userId, connect, disconnect]);

  useEffect(() => {
    if (messages.length > 0) listRef.current?.scrollToEnd({ animated: true });
  }, [messages.length]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return (
    <ScreenContainer padded={false}>
      <View style={styles.headerBlock}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text variant="body" color={colors.textSecondary}>
            {'‹ Back'}
          </Text>
        </Pressable>
        <Text variant="display">Community</Text>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={12}
      >
        {!loading && messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Text variant="body" color={colors.textSecondary}>
              Be the first to share your Day 1.
            </Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.accent} />}
            renderItem={({ item }) => (
              <MessageBubble message={item} isMine={item.user_id === userId} onReport={report} />
            )}
          />
        )}

        <Composer posting={posting} cooldownUntil={cooldownUntil} onSend={(content) => userId && send(userId, content)} />
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerBlock: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.xs, marginBottom: spacing.sm },
  flex: { flex: 1 },
  listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  emptyState: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.lg },
});
