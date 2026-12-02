import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { Avatar, Banner, Button, Divider, SectionHeader, Text, TextField } from '@/components/ui';
import { selectCurrentUser } from '@/features/auth/authSlice';
import { logout } from '@/features/auth/authThunks';
import { useUpdateMeMutation } from '@/features/users/usersApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { useTheme } from '@/theme';
import type { UpdateMeBody } from '@/types/api';
import { normalizeError } from '@/utils/apiError';
import { formatMemberSince } from '@/utils/format';

export default function ProfileScreen() {
  const t = useTheme();
  const dispatch = useAppDispatch();
  const me = useAppSelector(selectCurrentUser);
  const [updateMe, { isLoading: saving }] = useUpdateMeMutation();
  const [displayName, setDisplayName] = useState(me?.displayName ?? '');
  const [bio, setBio] = useState(me?.bio ?? '');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Re-sync the form when the saved profile changes (adjusting state during render, not in an effect).
  const [synced, setSynced] = useState({ displayName: me?.displayName, bio: me?.bio });
  if (synced.displayName !== me?.displayName || synced.bio !== me?.bio) {
    setSynced({ displayName: me?.displayName, bio: me?.bio });
    setDisplayName(me?.displayName ?? '');
    setBio(me?.bio ?? '');
  }

  if (!me) return null;

  const dirty = displayName.trim() !== me.displayName || bio.trim() !== me.bio;

  const save = async (body: UpdateMeBody) => {
    setError(null);
    setFieldErrors({});
    try {
      await updateMe(body).unwrap();
    } catch (err) {
      const n = normalizeError(err);
      setFieldErrors(n.fieldErrors);
      setError(n.message);
    }
  };

  const confirmLogout = () =>
    Alert.alert('Sign out?', 'You will need to sign in again to see your chats.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          setSigningOut(true);
          void dispatch(logout());
        },
      },
    ]);

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: t.colors.background }} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Avatar uri={me.avatarUrl} name={me.displayName} size={88} />
          <Text variant="heading">{me.displayName}</Text>
          <Text muted>@{me.username}</Text>
        </View>

        <SectionHeader title="Profile" />
        <View style={styles.card}>
          {error ? <Banner message={error} /> : null}
          <TextField
            label="Display name"
            value={displayName}
            onChangeText={setDisplayName}
            maxLength={50}
            error={fieldErrors.displayName}
          />
          <TextField
            label="Bio"
            value={bio}
            onChangeText={setBio}
            maxLength={160}
            multiline
            error={fieldErrors.bio}
            hint={`${bio.length}/160`}
            style={styles.bio}
          />
          <Button
            title="Save changes"
            disabled={!dirty || !displayName.trim()}
            loading={saving}
            onPress={() => save({ displayName: displayName.trim(), bio: bio.trim() })}
          />
        </View>

        <SectionHeader title="Privacy" />
        <View style={styles.card}>
          <SettingRow
            title="Show me in search"
            description="Other people can find you by name or username."
            value={me.settings.discoverable}
            disabled={saving}
            onChange={(v) => save({ settings: { discoverable: v } })}
          />
          <Divider />
          <SettingRow
            title="Only contacts can message me"
            description="People who aren't your contacts can't start a chat with you."
            value={me.settings.dmPolicy === 'contacts'}
            disabled={saving}
            onChange={(v) => save({ settings: { dmPolicy: v ? 'contacts' : 'everyone' } })}
          />
        </View>

        <SectionHeader title="Account" />
        <View style={styles.card}>
          <InfoRow label="Email" value={me.email} />
          <InfoRow label="Username" value={`@${me.username}`} />
          <Text variant="caption" muted>
            {formatMemberSince(me.createdAt)}
          </Text>
        </View>

        <View style={styles.card}>
          <Button title="Sign out" variant="danger" loading={signingOut} onPress={confirmLogout} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SettingRow({
  title,
  description,
  value,
  disabled,
  onChange,
}: {
  title: string;
  description: string;
  value: boolean;
  disabled?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <View style={styles.setting}>
      <View style={styles.settingText}>
        <Text variant="bodyStrong">{title}</Text>
        <Text variant="caption" muted>
          {description}
        </Text>
      </View>
      <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={title} />
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.info}>
      <Text muted>{label}</Text>
      <Text numberOfLines={1} style={styles.infoValue}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingBottom: 40 },
  hero: { alignItems: 'center', paddingVertical: 24, gap: 4 },
  card: { paddingHorizontal: 16, gap: 14, paddingBottom: 8 },
  bio: { minHeight: 80, textAlignVertical: 'top' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  settingText: { flex: 1, gap: 2 },
  info: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  infoValue: { flexShrink: 1 },
});
