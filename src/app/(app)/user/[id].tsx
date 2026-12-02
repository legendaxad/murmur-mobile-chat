import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Avatar, Button, ErrorState, LoadingState, Text } from '@/components/ui';
import { RelationshipAction } from '@/features/contacts/components/RelationshipAction';
import { useStartDirectChat } from '@/features/conversations/useStartDirectChat';
import { useProfileQuery } from '@/features/users/usersApi';
import { useTheme } from '@/theme';
import { errorMessage } from '@/utils/apiError';
import { formatMemberSince } from '@/utils/format';

export default function UserProfileScreen() {
  const t = useTheme();
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { data: profile, error, isLoading, refetch } = useProfileQuery(id, { skip: !/^[a-f0-9]{24}$/i.test(id) });
  const { start, pendingId } = useStartDirectChat();

  if (isLoading) return <LoadingState label="Loading profile" />;
  if (error || !profile) return <ErrorState message={errorMessage(error, 'User not found')} onRetry={refetch} />;

  return (
    <ScrollView style={{ backgroundColor: t.colors.background }} contentContainerStyle={styles.body}>
      <Avatar uri={profile.avatarUrl} name={profile.displayName} size={96} />
      <View style={styles.names}>
        <Text variant="heading">{profile.displayName}</Text>
        <Text muted>@{profile.username}</Text>
      </View>
      {profile.bio ? <Text style={styles.center}>{profile.bio}</Text> : null}
      <Text variant="caption" muted>
        {formatMemberSince(profile.memberSince)}
      </Text>
      {profile.relationship !== 'self' ? (
        <View style={styles.actions}>
          {profile.relationship !== 'blocked' ? (
            <Button title="Message" loading={pendingId === profile.id} onPress={() => void start(profile.id)} />
          ) : null}
          <RelationshipAction userId={profile.id} relationship={profile.relationship} />
          {profile.relationship === 'contacts' ? (
            <Text variant="caption" muted style={styles.center}>
              {"You're contacts"}
            </Text>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { alignItems: 'center', padding: 24, gap: 12 },
  names: { alignItems: 'center', gap: 2 },
  center: { textAlign: 'center' },
  actions: { alignSelf: 'stretch', gap: 10, marginTop: 12 },
});
