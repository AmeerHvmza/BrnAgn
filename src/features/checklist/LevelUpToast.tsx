import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { MotiView, AnimatePresence } from 'moti';
import { Text } from '../../components/Text';
import { colors, radii, spacing } from '../../theme';

interface LevelUpToastProps {
  level: number | null;
  onDismiss: () => void;
}

/** Non-blocking celebratory moment for a level-up (spec 3.4) -- a toast, never a modal. */
export function LevelUpToast({ level, onDismiss }: LevelUpToastProps) {
  useEffect(() => {
    if (level === null) return;
    const timer = setTimeout(onDismiss, 2200);
    return () => clearTimeout(timer);
  }, [level, onDismiss]);

  return (
    <AnimatePresence>
      {level !== null && (
        <MotiView
          from={{ opacity: 0, translateY: -20 }}
          animate={{ opacity: 1, translateY: 0 }}
          exit={{ opacity: 0, translateY: -20 }}
          style={styles.toast}
        >
          <Text variant="body" color={colors.textOnAccent}>
            ⭐ Level {level}!
          </Text>
        </MotiView>
      )}
    </AnimatePresence>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: spacing.md,
    alignSelf: 'center',
    backgroundColor: colors.accent,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    zIndex: 10,
  },
});
