import { Link } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Banner, Button, Text, TextField } from '@/components/ui';
import { useLoginMutation } from '@/features/auth/authApi';
import { noticeDismissed } from '@/features/auth/authSlice';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { validateLogin, type FieldErrors } from '@/features/auth/validation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme';
import { normalizeError } from '@/utils/apiError';

type Field = 'identifier' | 'password';

export default function LoginScreen() {
  const t = useTheme();
  const dispatch = useAppDispatch();
  const notice = useAppSelector((s) => s.auth.notice);
  const [login, { isLoading }] = useLoginMutation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  const submit = async () => {
    if (isLoading) return; // no duplicate requests
    if (notice) dispatch(noticeDismissed());
    const v = validateLogin({ identifier, password });
    setErrors(v);
    setFormError(null);
    if (Object.keys(v).length) return;

    try {
      // On success, authSlice updates and the protected route guard navigates to the app.
      await login({ identifier: identifier.trim(), password }).unwrap();
    } catch (err) {
      const n = normalizeError(err);
      setErrors(n.fieldErrors as FieldErrors<Field>);
      setFormError(n.message);
      setPassword('');
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to continue your conversations.">
      {notice ? <Banner message={notice} tone="info" /> : null}
      {formError ? <Banner message={formError} /> : null}
      <TextField
        label="Username or email"
        value={identifier}
        onChangeText={setIdentifier}
        error={errors.identifier}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
        submitBehavior="submit"
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button title="Sign in" onPress={submit} loading={isLoading} />
      <View style={styles.footer}>
        <Text muted>New here?</Text>
        <Link href="/register" replace accessibilityRole="link">
          <Text variant="bodyStrong" color={t.colors.primary}>
            Create an account
          </Text>
        </Link>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
});
