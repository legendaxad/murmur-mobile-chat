import { Image } from 'expo-image';
import { useMemo, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text as RNText,
  TextInput,
  View,
  type PressableProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { HIT_SIZE, useTheme, type Theme } from '@/theme';
import type { TypographyVariant } from '@/theme/typography';

/* ---------- Text ---------- */

export function Text({
  variant = 'body',
  muted,
  color,
  style,
  ...rest
}: TextProps & { variant?: TypographyVariant; muted?: boolean; color?: string }) {
  const t = useTheme();
  return (
    <RNText
      {...rest}
      style={[t.typography[variant], { color: color ?? (muted ? t.colors.textMuted : t.colors.text) }, style]}
    />
  );
}

/* ---------- Button ---------- */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading,
  disabled,
  compact,
  style,
  accessibilityLabel,
  ...rest
}: Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  variant?: ButtonVariant;
  loading?: boolean;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const isDisabled = disabled || loading;
  const palette = buttonPalette(t, variant);

  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: !!isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={onPress}
      hitSlop={compact ? 6 : undefined}
      style={({ pressed }) => [
        styles.button,
        compact && styles.buttonCompact,
        { backgroundColor: pressed ? palette.pressed : palette.bg, borderColor: palette.border },
        isDisabled && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} />
      ) : (
        <RNText style={[t.typography.bodyStrong, compact && t.typography.label, { color: palette.fg }]}>{title}</RNText>
      )}
    </Pressable>
  );
}

function buttonPalette(t: Theme, v: ButtonVariant) {
  const c = t.colors;
  switch (v) {
    case 'primary':
      return { bg: c.primary, pressed: c.primaryPressed, fg: c.textInverse, border: 'transparent' };
    case 'secondary':
      return { bg: c.primarySoft, pressed: c.border, fg: c.primary, border: 'transparent' };
    case 'danger':
      return { bg: c.dangerSoft, pressed: c.border, fg: c.danger, border: 'transparent' };
    case 'ghost':
      return { bg: 'transparent', pressed: c.surfaceAlt, fg: c.primary, border: c.border };
  }
}

/* ---------- TextField ---------- */

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function TextField({ label, error, hint, style, onFocus, onBlur, ref, ...rest }: TextFieldProps) {
  const t = useTheme();
  const [focused, setFocused] = useState(false);
  const borderColor = error ? t.colors.danger : focused ? t.colors.primary : t.colors.border;

  return (
    <View style={styles.field}>
      <Text variant="label" muted>
        {label}
      </Text>
      <TextInput
        ref={ref}
        {...rest}
        accessibilityLabel={label}
        accessibilityHint={error ?? hint}
        placeholderTextColor={t.colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          t.typography.body,
          { color: t.colors.text, backgroundColor: t.colors.surfaceAlt, borderColor },
          style as StyleProp<TextStyle>,
        ]}
      />
      {error ? (
        <Text variant="caption" color={t.colors.danger} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text variant="caption" muted>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

/* ---------- Avatar ---------- */

export function Avatar({ uri, name, size = 44 }: { uri?: string | null; name: string; size?: number }) {
  const t = useTheme();
  const initials = useMemo(
    () =>
      name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase() ?? '')
        .join('') || '?',
    [name],
  );
  const dim = { width: size, height: size, borderRadius: size / 2 };

  if (uri && /^https:\/\//i.test(uri)) {
    return (
      <Image
        source={{ uri }}
        style={[dim, { backgroundColor: t.colors.surfaceAlt }]}
        contentFit="cover"
        transition={150}
        accessibilityIgnoresInvertColors
        accessible={false}
      />
    );
  }
  return (
    <View style={[dim, styles.center, { backgroundColor: t.colors.primarySoft }]} accessible={false}>
      <RNText style={{ color: t.colors.primary, fontWeight: '600', fontSize: size * 0.38 }}>{initials}</RNText>
    </View>
  );
}

/* ---------- States ---------- */

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={[styles.state, { backgroundColor: t.colors.background }]} accessibilityLabel={label}>
      <ActivityIndicator color={t.colors.primary} />
    </View>
  );
}

export function EmptyState({ title, message, action }: { title: string; message?: string; action?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.state, { backgroundColor: t.colors.background }]}>
      <Text variant="heading" style={styles.centerText}>
        {title}
      </Text>
      {message ? (
        <Text muted style={styles.centerText}>
          {message}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.state, { backgroundColor: t.colors.background }]} accessibilityRole="alert">
      <Text variant="bodyStrong" style={styles.centerText}>
        {message}
      </Text>
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

export function Banner({ message, tone = 'danger' }: { message: string; tone?: 'danger' | 'info' }) {
  const t = useTheme();
  const bg = tone === 'danger' ? t.colors.dangerSoft : t.colors.primarySoft;
  const fg = tone === 'danger' ? t.colors.danger : t.colors.primary;
  return (
    <View style={[styles.banner, { backgroundColor: bg }]} accessibilityRole="alert">
      <Text variant="label" color={fg}>
        {message}
      </Text>
    </View>
  );
}

/* ---------- Badge ---------- */

export function Badge({ count }: { count: number }) {
  const t = useTheme();
  if (count <= 0) return null;
  return (
    <View style={[styles.badge, { backgroundColor: t.colors.badge }]}>
      <RNText style={styles.badgeText}>{count > 99 ? '99+' : count}</RNText>
    </View>
  );
}

/* ---------- Divider / Section ---------- */

export function SectionHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text variant="label" muted style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Divider() {
  const t = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: t.colors.border }} />;
}

const styles = StyleSheet.create({
  button: {
    minHeight: HIT_SIZE,
    paddingHorizontal: 20,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonCompact: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18 },
  field: { gap: 6 },
  input: { minHeight: HIT_SIZE, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  banner: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  section: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 8,
  },
});
