import React, { useState } from 'react';
import { TextInput, StyleSheet, View, Alert } from 'react-native';
import { Link, router } from 'expo-router';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { Button } from '../../src/components/Button';
import { supabase } from '../../src/lib/supabase';
import { ensureUserRow } from '../../src/lib/api';
import { colors, radii, spacing } from '../../src/theme';

export default function SignUpScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!email.trim() || password.length < 6) {
      Alert.alert('Almost there', 'Enter a valid email and a password with at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({ email: email.trim(), password });
      if (error) throw error;

      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

      if (data.session && data.user) {
        await ensureUserRow(data.user.id, data.user.email ?? email.trim(), timezone);
        router.replace('/onboarding');
      } else {
        Alert.alert('Check your email', 'Confirm your email address, then sign in to continue.');
        router.replace('/(auth)/sign-in');
      }
    } catch (err) {
      Alert.alert('Sign up failed', err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text variant="display">Start your reset</Text>
        <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
          21 days. Small daily wins. Let's build the habit.
        </Text>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor={colors.textSecondary}
          autoCapitalize="none"
          keyboardType="email-address"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor={colors.textSecondary}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <Button label="Create account" onPress={onSubmit} loading={loading} style={styles.button} />

        <Link href="/(auth)/sign-in" style={styles.link}>
          <Text variant="caption" color={colors.accent}>
            Already have an account? Sign in
          </Text>
        </Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: spacing.md },
  subtitle: { marginBottom: spacing.lg },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  button: { marginTop: spacing.sm },
  link: { alignSelf: 'center', marginTop: spacing.md },
});
