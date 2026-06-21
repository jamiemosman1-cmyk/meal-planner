import { useAuth } from '@/src/providers/AuthProvider';
import { font, radius, spacing } from '@/src/theme/tokens';
import { useTheme } from '@/src/theme/useTheme';
import React, { useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

export default function SignIn() {
  const t = useTheme();
  const { signUpWithPassword, signInWithPassword } = useAuth();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.includes('@')) return Alert.alert('Enter a valid email');
    if (password.length < 6) return Alert.alert('Password must be at least 6 characters');

    setBusy(true);

    try {
      if (mode === 'sign-up') {
        await signUpWithPassword(email, password);
        Alert.alert('Account created', 'You can now sign in with this email and password.');
        setMode('sign-in');
      } else {
        await signInWithPassword(email, password);
      }
    } catch (e: any) {
      Alert.alert('Sign in failed', e.message ?? String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: t.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={[styles.title, { color: t.text }]}>Meal Planner</Text>

        <Text style={[styles.subtitle, { color: t.textMuted }]}>
          {mode === 'sign-in'
            ? 'Sign in with your email and password.'
            : 'Create your account first, then sign in.'}
        </Text>

        <TextInput
          style={[
            styles.input,
            { backgroundColor: t.surface, color: t.text, borderColor: t.border },
          ]}
          placeholder="you@example.com"
          placeholderTextColor={t.textMuted}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          inputMode="email"
          value={email}
          onChangeText={setEmail}
          editable={!busy}
        />

        <TextInput
          style={[
            styles.input,
            { backgroundColor: t.surface, color: t.text, borderColor: t.border },
          ]}
          placeholder="Password"
          placeholderTextColor={t.textMuted}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          editable={!busy}
        />

        <PrimaryButton
          label={mode === 'sign-in' ? 'Sign in' : 'Create account'}
          onPress={handleSubmit}
          busy={busy}
          theme={t}
        />

        <Pressable
          onPress={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
          disabled={busy}
        >
          <Text style={[styles.link, { color: t.primary }]}>
            {mode === 'sign-in'
              ? 'Need an account? Create one'
              : 'Already have an account? Sign in'}
          </Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function PrimaryButton({
  label,
  onPress,
  busy,
  theme,
}: {
  label: string;
  onPress: () => void;
  busy: boolean;
  theme: ReturnType<typeof useTheme>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.primary, opacity: busy ? 0.6 : pressed ? 0.85 : 1 },
      ]}
    >
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center' },
  inner: { padding: spacing.xl, gap: spacing.md },
  title: { fontSize: font.size.xl, fontWeight: '700' },
  subtitle: { fontSize: font.size.body, lineHeight: 22, marginBottom: spacing.sm },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: font.size.body,
  },
  button: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  buttonText: { color: '#fff', fontSize: font.size.body, fontWeight: '600' },
  link: { textAlign: 'center', fontSize: font.size.body, paddingVertical: spacing.sm },
});