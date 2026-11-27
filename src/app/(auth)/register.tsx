import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Banner, Button, Text, TextField } from '@/components/ui';
import { useRegisterMutation } from '@/features/auth/authApi';
import { AuthLayout } from '@/features/auth/components/AuthLayout';
import { validateRegister, type FieldErrors } from '@/features/auth/validation';
import { useTheme } from '@/theme';
import { normalizeError } from '@/utils/apiError';

type Field = 'username' | 'email' | 'displayName' | 'password';

export default function RegisterScreen() {
  const t = useTheme();
  const [register, { isLoading }] = useRegisterMutation();
  const [form, setForm] = useState<Record<Field, string>>({ username: '', email: '', displayName: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<Field>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (k: Field) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (isLoading) return;
    const v = validateRegister(form);
    setErrors(v);
    setFormError(null);
    if (Object.keys(v).length) return;

    try {
      await register({
        username: form.username.trim().toLowerCase(),
        email: form.email.trim().toLowerCase(),
        displayName: form.displayName.trim(),
        password: form.password,
      }).unwrap();
    } catch (err) {
      const n = normalizeError(err);
      setErrors(n.fieldErrors as FieldErrors<Field>);
      setFormError(n.message);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Pick a username people can find you by.">
      {formError ? <Banner message={formError} /> : null}
      <TextField
        label="Display name"
        value={form.displayName}
        onChangeText={set('displayName')}
        error={errors.displayName}
        autoComplete="name"
        textContentType="name"
        maxLength={50}
      />
      <TextField
        label="Username"
        value={form.username}
        onChangeText={set('username')}
        error={errors.username}
        hint="3–30 characters: letters, numbers, _ and ."
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username-new"
        textContentType="username"
        maxLength={30}
      />
      <TextField
        label="Email"
        value={form.email}
        onChangeText={set('email')}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={form.password}
        onChangeText={set('password')}
        error={errors.password}
        hint="At least 8 characters, with a letter and a number"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        maxLength={128}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <Button title="Create account" onPress={submit} loading={isLoading} />
      <View style={styles.footer}>
        <Text muted>Already have an account?</Text>
        <Link href="/login" replace accessibilityRole="link">
          <Text variant="bodyStrong" color={t.colors.primary}>
            Sign in
          </Text>
        </Link>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
});
