import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '../src/stores/authStore';
import { hasCompletedOnboarding } from '../src/lib/api';
import { AppSplash } from '../src/components/AppSplash';

/**
 * Routing gate (spec 3.1 edge case): "onboarding complete" is defined as the
 * existence of a progress row, not just being signed in. A user who closes
 * the app mid-onboarding has no progress row yet and must be sent back to
 * onboarding, never shown a broken/partial checklist.
 */
export default function RoutingGate() {
  const session = useAuthStore((s) => s.session);
  const initializing = useAuthStore((s) => s.initializing);
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setCheckingOnboarding(false);
      return;
    }
    setCheckingOnboarding(true);
    hasCompletedOnboarding(session.user.id)
      .then((complete) => {
        if (!cancelled) {
          setOnboardingComplete(complete);
          setCheckingOnboarding(false);
        }
      })
      .catch(() => {
        if (!cancelled) setCheckingOnboarding(false);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  if (initializing || (session && checkingOnboarding)) {
    return <AppSplash />;
  }

  if (!session) return <Redirect href="/(auth)/sign-in" />;
  if (!onboardingComplete) return <Redirect href="/onboarding" />;
  return <Redirect href="/(app)" />;
}
