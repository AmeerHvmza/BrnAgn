import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors, typography } from '../theme';

/**
 * JS-rendered continuation of the native splash (see app.json's
 * expo-splash-screen config + assets/splash.png for the static image shown
 * before any JS has run). Rendered by the root layout while fonts load, and
 * again by the routing gate while the auth/onboarding check resolves, so the
 * user sees one continuous brand moment rather than a native-splash-to-blank
 * jump cut.
 */
export function AppSplash() {
  const glow = useSharedValue(0);

  useEffect(() => {
    glow.value = withRepeat(
      withTiming(1, { duration: 1900, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [glow]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: 0.82 + glow.value * 0.18,
    textShadowRadius: 6 + glow.value * 18,
  }));

  return (
    <View style={styles.container}>
      <Animated.Text
        style={[styles.title, animatedStyle]}
        accessibilityRole="text"
        accessibilityLabel="BrnAgn"
      >
        BrnAgn
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  title: {
    ...typography.display,
    fontSize: 32,
    letterSpacing: 4,
    color: colors.accent,
    textShadowColor: colors.accent,
    textShadowOffset: { width: 0, height: 0 },
  },
});
