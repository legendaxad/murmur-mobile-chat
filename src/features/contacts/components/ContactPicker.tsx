import { FlatList, StyleSheet, View } from 'react-native';

import { UserRow } from '@/components/common/UserRow';
import { Divider, EmptyState, ErrorState, LoadingState, Text } from '@/components/ui';
import { useTheme } from '@/theme';
import type { PublicUser } from '@/types/api';
import { errorMessage } from '@/utils/apiError';

import { useContactsQuery } from '../contactsApi';

/** Multi-select over the user's contacts (the backend only allows contacts in groups). */
export function ContactPicker({
  selected,
  onToggle,
  excludeIds,
  header,
}: {
  selected: ReadonlySet<string>;
  onToggle: (user: PublicUser) => void;
  excludeIds?: ReadonlySet<string>;
  header?: React.ReactElement;
}) {
  const t = useTheme();
  const { data, isLoading, error, refetch } = useContactsQuery();
  const contacts = (data ?? []).filter((c) => !excludeIds?.has(c.id));

  if (isLoading) return <LoadingState label="Loading contacts" />;
  if (error) return <ErrorState message={errorMessage(error)} onRetry={refetch} />;

  return (
    <FlatList
      data={contacts}
      keyExtractor={(u) => u.id}
      ListHeaderComponent={header}
      ItemSeparatorComponent={Divider}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        <View style={styles.empty}>
          <EmptyState
            title="No contacts to add"
            message="Only your contacts can be added. Find people in Discover and send them a request."
          />
        </View>
      }
      renderItem={({ item }) => {
        const isSelected = selected.has(item.id);
        return (
          <UserRow
            user={item}
            selected={isSelected}
            onPress={() => onToggle(item)}
            right={
              <View
                style={[
                  styles.check,
                  { borderColor: isSelected ? t.colors.primary : t.colors.border },
                  isSelected && { backgroundColor: t.colors.primary },
                ]}
              >
                {isSelected ? <Text color={t.colors.textInverse}>✓</Text> : null}
              </View>
            }
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  empty: { minHeight: 280 },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
