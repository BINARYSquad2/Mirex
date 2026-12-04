import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/auth/auth-context';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { register } from '@/services/auth';
import { useTheme } from '@/hooks/use-theme';

export default function RegisterScreen() {
  const { isLoading: authLoading, token, user, setSession, logout } = useAuth();
  const theme = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleRegister() {
    setError('');
    if (!name.trim() || !email.trim() || !password) {
      setError('Заполните имя, email и пароль');
      return;
    }
    if (password.length < 8) {
      setError('Пароль должен содержать не менее 8 символов');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await register(name.trim(), email.trim(), password);
      setSession(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать аккаунт');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (authLoading) {
    return (
      <ThemedView style={styles.centered}>
        <ActivityIndicator color={theme.text} />
      </ThemedView>
    );
  }

  if (token) {
    return (
      <ThemedView style={styles.centered}>
        <SafeAreaView style={styles.accountCard}>
          <ThemedText type="subtitle">Вы авторизованы</ThemedText>
          <ThemedText themeColor="textSecondary">{user?.email ?? 'Аккаунт Mirex'}</ThemedText>
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              { backgroundColor: theme.text },
              pressed && styles.pressed,
            ]}
            onPress={logout}>
            <ThemedText style={{ color: theme.background }}>Выйти</ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.screen}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.keyboardView}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}>
            <ThemedView style={styles.header}>
              <ThemedText type="title">Создать аккаунт</ThemedText>
              <ThemedText themeColor="textSecondary">
                Начните работу с Mirex
              </ThemedText>
            </ThemedView>

            <ThemedView style={styles.form}>
              <ThemedView style={styles.field}>
                <ThemedText type="smallBold">Имя</ThemedText>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Алексей"
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="words"
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.backgroundSelected },
                  ]}
                />
              </ThemedView>

              <ThemedView style={styles.field}>
                <ThemedText type="smallBold">Email</ThemedText>
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.backgroundSelected },
                  ]}
                />
              </ThemedView>

              <ThemedView style={styles.field}>
                <ThemedText type="smallBold">Пароль</ThemedText>
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Минимум 8 символов"
                  placeholderTextColor={theme.textSecondary}
                  secureTextEntry
                  style={[
                    styles.input,
                    { color: theme.text, borderColor: theme.backgroundSelected },
                  ]}
                />
              </ThemedView>

              {error ? (
                <ThemedText style={styles.error} themeColor="textSecondary">
                  {error}
                </ThemedText>
              ) : null}

              <Pressable
                disabled={isSubmitting}
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: theme.text },
                  pressed && styles.pressed,
                  isSubmitting && styles.disabled,
                ]}
                onPress={handleRegister}>
                {isSubmitting ? (
                  <ActivityIndicator color={theme.background} />
                ) : (
                  <ThemedText style={{ color: theme.background }}>Создать аккаунт</ThemedText>
                )}
              </Pressable>

              <ThemedView style={styles.loginRow}>
                <ThemedText themeColor="textSecondary">Уже есть аккаунт?</ThemedText>
                <Pressable onPress={() => router.push('/login')}>
                  <ThemedText type="linkPrimary">Войти</ThemedText>
                </Pressable>
              </ThemedView>
            </ThemedView>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  safeArea: { flex: 1 },
  keyboardView: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.six,
  },
  header: { gap: Spacing.one, marginBottom: Spacing.five },
  form: { gap: Spacing.three },
  field: { gap: Spacing.one },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
    fontSize: 16,
  },
  primaryButton: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.6 },
  error: { color: '#D92D20' },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.one,
  },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  accountCard: {
    width: '90%',
    maxWidth: 440,
    gap: Spacing.three,
  },
});
