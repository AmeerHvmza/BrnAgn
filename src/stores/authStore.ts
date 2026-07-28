import { create } from 'zustand';
import { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { cancelAllLifeResetNotifications } from '../lib/notifications';
import { useProgramStore } from './programStore';
import { useProgressStore } from './progressStore';
import { useNotificationStore } from './notificationStore';
import { useCommunityStore } from './communityStore';
import { useCoachStore } from './coachStore';

interface AuthState {
  session: Session | null;
  initializing: boolean;
  init: () => () => void; // returns unsubscribe
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  initializing: true,
  init: () => {
    supabase.auth.getSession().then(({ data }) => {
      set({ session: data.session, initializing: false });
    });
    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, initializing: false });
    });
    return () => subscription.subscription.unsubscribe();
  },
  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null });
    useProgramStore.getState().reset();
    useProgressStore.getState().reset();
    useNotificationStore.getState().reset();
    useCommunityStore.getState().reset();
    useCoachStore.getState().reset();
    await cancelAllLifeResetNotifications();
  },
}));
