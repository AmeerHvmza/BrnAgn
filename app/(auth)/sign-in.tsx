import React, { useState } from 'react';
import { TextInput, StyleSheet, View, Alert } from 'react-native';
import { Link, router } from 'expo-router';
import { ScreenContainer } from '../../src/components/ScreenContainer';
import { Text } from '../../src/components/Text';
import { Button } from '../../src/components/Button';
import { supabase } from '../../src/lib/supabase';
import { colors, radii, spacing } from '../../src/theme';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      router.replace('/');
    } catch (err) {
      Alert.alert('Sign in failed', err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text variant="display">Welcome back</Text>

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

        <Button label="Sign in" onPress={onSubmit} loading={loading} style={styles.button} />

        <Link href="/(auth)/sign-up" style={styles.link}>
          <Text variant="caption" color={colors.accent}>
            New here? Create an account
          </Text>
        </Link>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, justifyContent: 'center', gap: spacing.md },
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
