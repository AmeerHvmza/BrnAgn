import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { MotiView } from 'moti';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { ProgressDots } from '../../src/components/ProgressDots';
import { Text } from '../../src/components/Text';
import { CategoryStep, DifficultyStep, GoalStep } from '../../src/features/onboarding/steps';
import { useOnboardingStore, ONBOARDING_STEP_COUNT } from '../../src/stores/onboardingStore';
import { CATEGORIES } from '../../src/constants/categories';
import { useAuthStore } from '../../src/stores/authStore';
import { submitOnboarding } from '../../src/lib/api';
import { useProgramStore } from '../../src/stores/programStore';
import { useProgressStore } from '../../src/stores/progressStore';
import { colors, spacing } from '../../src/theme';

export default function OnboardingScreen() {
  const { step, categoryLevels, goalText, difficultyMode, setCategoryLevel, setGoalText, setDifficultyMode, goNext, goBack } =
    useOnboardingStore();
  const session = useAuthStore((s) => s.session);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (finalDifficulty: 'easy' | 'hard') => {
    if (!session) return;
    setSubmitting(true);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const { days, progress } = await submitOnboarding({
        userId: session.user.id,
        timezone,
        categoryLevels: categoryLevels as Required<typeof categoryLevels>,
        goalText: goalText.trim(),
        difficultyMode: finalDifficulty,
      });
      useProgramStore.setState({ days });
      useProgressStore.setState({ progress });
      router.replace('/onboarding/preview');
    } catch (err) {
      Alert.alert('Could not generate your program', err instanceof Error ? err.message : 'Please try again.');
      setSubmitting(false);
    }
  };

  const isCategoryStep = step < CATEGORIES.length;
  const isGoalStep = step === CATEGORIES.length;
  const isDifficultyStep = step === CATEGORIES.length + 1;

  return (
    <ScreenContainer>
      <View style={styles.header}>
        {step > 0 && (
          <Pressable onPress={goBack} hitSlop={12} style={styles.backButton}>
            <Text variant="body" color={colors.textSecondary}>
              {'‹ Back'}
            </Text>
          </Pressable>
        )}
        <ProgressDots total={ONBOARDING_STEP_COUNT} current={step} />
        <Text variant="caption" color={colors.textSecondary} style={styles.stepCounter}>
          Step {step + 1} of {ONBOARDING_STEP_COUNT}
        </Text>
      </View>

      <MotiView
        key={step}
        from={{ opacity: 0, translateX: 24 }}
        animate={{ opacity: 1, translateX: 0 }}
        transition={{ type: 'timing', duration: 220 }}
        style={styles.stepContainer}
      >
        {isCategoryStep && (
          <CategoryStep
            category={CATEGORIES[step]}
            value={categoryLevels[CATEGORIES[step]]}
            onSelect={(level) => {
              setCategoryLevel(CATEGORIES[step], level);
              goNext();
            }}
          />
        )}
        {isGoalStep && <GoalStep value={goalText} onChange={setGoalText} onContinue={goNext} />}
        {isDifficultyStep && (
          <DifficultyStep
            value={difficultyMode}
            onSelect={(mode) => {
              setDifficultyMode(mode);
              submit(mode);
            }}
          />
        )}
        {submitting && (
          <Text variant="body" color={colors.textSecondary} style={{ textAlign: 'center', marginTop: spacing.lg }}>
            Building your 21-day program…
          </Text>
        )}
      </MotiView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.md },
  backButton: { marginBottom: spacing.sm },
  stepCounter: { marginTop: spacing.sm, textAlign: 'center' },
  stepContainer: { flex: 1 },
});
