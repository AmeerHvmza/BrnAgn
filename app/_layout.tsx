import React, { useEffect } from 'react';
import { LogBox } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { MarcellusSC_400Regular } from '@expo-google-fonts/marcellus-sc';
import {
  CrimsonPro_500Medium,
  CrimsonPro_600SemiBold,
  CrimsonPro_700Bold,
} from '@expo-google-fonts/crimson-pro';
import { useAuthStore } from '../src/stores/authStore';
import { AppSplash } from '../src/components/AppSplash';
import { colors } from '../src/theme';

// React Native's own <Modal> component wraps its content in the legacy
// core SafeAreaView internally (unrelated to our ScreenContainer, which
// already uses react-native-safe-area-context everywhere). This is a
// known RN-internal warning, not something app code can trigger fix for
// short of dropping the built-in Modal component, so it's muted here.
LogBox.ignoreLogs(["SafeAreaView has been deprecated"]);

// Keep the native splash (assets/splash.png, configured in app.json) up
// until the JS-rendered AppSplash below has mounted, so there's no gap of
// blank/unstyled content between the two -- one continuous brand moment.
SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const init = useAuthStore((s) => s.init);

  const [fontsLoaded] = useFonts({
    MarcellusSC_400Regular,
    CrimsonPro_500Medium,
    CrimsonPro_600SemiBold,
    CrimsonPro_700Bold,
  });

  useEffect(() => {
    const unsubscribe = init();
    return unsubscribe;
  }, [init]);

  // AppSplash (below) is on screen from the very first render regardless of
  // fontsLoaded, so it's always safe to hand off from the native splash here.
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Knight theme's type scale depends on these fonts -- hold the whole app
  // behind the same JS splash for the brief moment they take to load,
  // rather than flashing system-font text first.
  if (!fontsLoaded) {
    return <AppSplash />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      />
    </SafeAreaProvider>
  );
}
