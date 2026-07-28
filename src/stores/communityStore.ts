import { create } from 'zustand';
import { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { fetchCommunityHandle, fetchMessages, postMessage, reportMessage } from '../lib/api';
import { Message } from '../types/domain';

export const MESSAGE_MAX_LENGTH = 500;
export const POST_COOLDOWN_MS = 10_000;

interface CommunityState {
  messages: Message[];
  myHandle: string | null;
  loading: boolean;
  posting: boolean;
  cooldownUntil: number | null;
  channel: RealtimeChannel | null;
  /** Loads the feed, the current user's handle, and opens the Realtime subscription. Idempotent per session. */
  connect: (userId: string) => Promise<void>;
  disconnect: () => void;
  refresh: () => Promise<void>;
  send: (userId: string, content: string) => Promise<void>;
  report: (messageId: string) => Promise<void>;
  reset: () => void;
}

export const useCommunityStore = create<CommunityState>((set, get) => ({
  messages: [],
  myHandle: null,
  loading: false,
  posting: false,
  cooldownUntil: null,
  channel: null,
  connect: async (userId) => {
    if (get().channel) return; // Already connected this session.
    set({ loading: true });
    try {
      const [handle, messages] = await Promise.all([fetchCommunityHandle(userId), fetchMessages()]);
      set({ myHandle: handle, messages, loading: false });
    } catch {
      set({ loading: false });
    }

    // Realtime (spec 3.9): postgres_changes INSERT so every connected client
    // sees new messages within a couple seconds, no manual refresh needed.
    const channel = supabase
      .channel('messages-feed')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const incoming = payload.new as Message;
        set((state) =>
          state.messages.some((m) => m.id === incoming.id)
            ? state
            : { messages: [...state.messages, incoming] }
        );
      })
      .subscribe();

    set({ channel });
  },
  disconnect: () => {
    const { channel } = get();
    if (channel) supabase.removeChannel(channel);
    set({ channel: null });
  },
  refresh: async () => {
    try {
      const messages = await fetchMessages();
      set({ messages });
    } catch {
      // Realtime subscription remains the primary path; pull-to-refresh is just a fallback (spec 4.6).
    }
  },
  send: async (userId, content) => {
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MESSAGE_MAX_LENGTH) return;
    const { myHandle, cooldownUntil } = get();
    if (!myHandle || (cooldownUntil && Date.now() < cooldownUntil)) return;

    set({ posting: true });
    try {
      await postMessage(userId, myHandle, trimmed);
      set({ cooldownUntil: Date.now() + POST_COOLDOWN_MS });
    } finally {
      set({ posting: false });
    }
  },
  report: async (messageId) => {
    await reportMessage(messageId);
    set((state) => ({
      messages: state.messages.map((m) => (m.id === messageId ? { ...m, reported: true } : m)),
    }));
  },
  reset: () => {
    get().disconnect();
    set({ messages: [], myHandle: null, loading: false, posting: false, cooldownUntil: null });
  },
}));
