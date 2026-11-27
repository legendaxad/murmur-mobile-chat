import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { SearchInput } from '@/components/common/SearchInput';
import { UserRow } from '@/components/common/UserRow';
import { Button, Divider, EmptyState, ErrorState, LoadingState, SectionHeader } from '@/components/ui';
import { RelationshipAction } from '@/features/contacts/components/RelationshipAction';
import {
  useAcceptContactRequestMutation,
  useContactRequestsQuery,
  useContactsQuery,
  useRemoveContactRequestMutation,
} from '@/features/contacts/contactsApi';
import { useStartDirectChat } from '@/features/conversations/useStartDirectChat';
import { useSearchUsersQuery } from '@/features/users/usersApi';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useTheme } from '@/theme';
import type { ContactRequest, PublicUser, SearchUser } from '@/types/api';
import { errorMessage } from '@/utils/apiError';

const openProfile = (id: string) => router.push({ pathname: '/user/[id]', params: { id } });

/**
 * People search uses the backend, which only returns discoverable users and hides blocked ones.
 * Nobody is listed until the user types a search: there's no "browse all users".
 */
export default function DiscoverScreen() {
  const t = useTheme();
  const [query, setQuery] = useState('');
  const q = useDebouncedValue(query.trim(), 350);

  return (
    <View style={[styles.root, { backgroundColor: t.colors.background }]}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button
              title="New group"
              compact
              variant="secondary"
              style={styles.headerButton}
              onPress={() => router.push('/new-group')}
            />
          ),
        }}
      />
      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search by name or @username"
        accessibilityLabel="Search people"
        maxLength={50}
      />
      {q ? <SearchResults q={q} /> : <ContactsHome />}
    </View>
  );
}

function SearchResults({ q }: { q: string }) {
  const { data, isFetching, error, refetch } = useSearchUsersQuery(q);
  const { start, pendingId } = useStartDirectChat();

  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;
  if (!data) return <LoadingState label="Searching" />;

  return (
    <FlatList<SearchUser>
      data={data}
      keyExtractor={(u) => u.id}
      ItemSeparatorComponent={Divider}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={isFetching} onRefresh={() => void refetch()} />}
      ListEmptyComponent={<EmptyState title="No one found" message={`No discoverable people match “${q}”.`} />}
      renderItem={({ item }) => (
        <UserRow
          user={item}
          onPress={() => openProfile(item.id)}
          right={
            <View style={styles.actions}>
              <RelationshipAction userId={item.id} relationship={item.relationship} />
              {item.relationship !== 'blocked' ? (
                <Button
                  title="Message"
                  compact
                  loading={pendingId === item.id}
                  onPress={() => void start(item.id)}
                  accessibilityLabel={`Message ${item.displayName}`}
                />
              ) : null}
            </View>
          }
        />
      )}
    />
  );
}

type Row = { kind: 'request'; request: ContactRequest } | { kind: 'contact'; user: PublicUser };

function ContactsHome() {
  const contacts = useContactsQuery();
  const requests = useContactRequestsQuery();
  const { start, pendingId } = useStartDirectChat();
  const [accept] = useAcceptContactRequestMutation();
  const [remove] = useRemoveContactRequestMutation();

  if (contacts.isLoading || requests.isLoading) return <LoadingState label="Loading contacts" />;
  if (contacts.error) return <ErrorState message={errorMessage(contacts.error)} onRetry={contacts.refetch} />;

  const incoming = (requests.data ?? []).filter((r) => r.direction === 'incoming');
  const outgoing = (requests.data ?? []).filter((r) => r.direction === 'outgoing');
  const sections: { title: string; rows: Row[] }[] = [
    { title: 'Requests', rows: incoming.map((request) => ({ kind: 'request' as const, request })) },
    { title: 'Sent requests', rows: outgoing.map((request) => ({ kind: 'request' as const, request })) },
    { title: 'Contacts', rows: (contacts.data ?? []).map((user) => ({ kind: 'contact' as const, user })) },
  ].filter((s) => s.rows.length > 0);

  const act = (fn: () => Promise<unknown>) => fn().catch((err: unknown) => Alert.alert('Something went wrong', errorMessage(err)));

  const flat = sections.flatMap((s) => [{ header: s.title } as const, ...s.rows.map((r) => ({ row: r }))]);

  return (
    <FlatList
      data={flat}
      keyExtractor={(item, i) =>
        'header' in item ? `h-${item.header}` : item.row.kind === 'request' ? `r-${item.row.request.id}` : `c-${item.row.user.id}-${i}`
      }
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={contacts.isFetching || requests.isFetching}
          onRefresh={() => {
            void contacts.refetch();
            void requests.refetch();
          }}
        />
      }
      ListEmptyComponent={
        <EmptyState title="Find people" message="Search by name or @username to add contacts and start chatting." />
      }
      contentContainerStyle={flat.length === 0 ? styles.grow : undefined}
      renderItem={({ item }) => {
        if ('header' in item) return <SectionHeader title={item.header} />;
        const { row } = item;
        if (row.kind === 'contact') {
          return (
            <UserRow
              user={row.user}
              onPress={() => openProfile(row.user.id)}
              right={
                <Button title="Message" compact loading={pendingId === row.user.id} onPress={() => void start(row.user.id)} />
              }
            />
          );
        }
        const r = row.request;
        return (
          <UserRow
            user={r.user}
            onPress={() => openProfile(r.user.id)}
            right={
              r.direction === 'incoming' ? (
                <View style={styles.actions}>
                  <Button title="Decline" compact variant="ghost" onPress={() => act(() => remove(r.id).unwrap())} />
                  <Button title="Accept" compact onPress={() => act(() => accept(r.id).unwrap())} />
                </View>
              ) : (
                <Button title="Cancel" compact variant="ghost" onPress={() => act(() => remove(r.id).unwrap())} />
              )
            }
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  actions: { flexDirection: 'row', gap: 8 },
  grow: { flexGrow: 1 },
  headerButton: { marginRight: 12 },
});
