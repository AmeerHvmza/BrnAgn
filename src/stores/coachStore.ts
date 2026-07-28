import { create } from 'zustand';
import { fetchCoachMessages, sendCoachMessage } from '../lib/api';
import { CoachMessage } from '../types/domain';

const NETWORK_ERROR_FALLBACK =
  "The mentor is resting right now. Try again in a moment.";

function localMessage(role: CoachMessage['role'], content: string): CoachMessage {
  return {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    user_id: '',
    role,
    content,
    created_at: new Date().toISOString(),
  };
}

interface CoachState {
  messages: CoachMessage[];
  loading: boolean;
  sending: boolean;
  loaded: boolean;
  loadHistory: (userId: string) => Promise<void>;
  send: (content: string) => Promise<void>;
  reset: () => void;
}

export const useCoachStore = create<CoachState>((set, get) => ({
  messages: [],
  loading: false,
  sending: false,
  loaded: false,
  loadHistory: async (userId) => {
    if (get().loaded) return; // Persists across screen visits within a session; sign-out resets it.
    set({ loading: true });
    try {
      const messages = await fetchCoachMessages(userId);
      set({ messages, loading: false, loaded: true });
    } catch {
      set({ loading: false });
    }
  },
  send: async (content) => {
    const trimmed = content.trim();
    if (!trimmed || get().sending) return;

    // Optimistic append so the UI feels instant; the server-persisted rows
    // are re-fetched on next full history load, this local echo never needs
    // reconciling against a server id since coach_messages is never edited.
    set((state) => ({ messages: [...state.messages, localMessage('user', trimmed)], sending: true }));

    try {
      const response = await sendCoachMessage(trimmed);
      // Rate-limit / graceful-error replies from the Edge Function are just
      // shown as a normal Kael message in the thread (spec 4), no separate
      // error UI, and deliberately not re-persisted to history since the
      // server itself didn't write them to coach_messages.
      set((state) => ({ messages: [...state.messages, localMessage('assistant', response.reply)] }));
    } catch {
      set((state) => ({ messages: [...state.messages, localMessage('assistant', NETWORK_ERROR_FALLBACK)] }));
    } finally {
      set({ sending: false });
    }
  },
  reset: () => set({ messages: [], loading: false, sending: false, loaded: false }),
}));
