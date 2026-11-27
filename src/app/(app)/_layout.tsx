import { Stack } from 'expo-router';

import { selectCurrentUser } from '@/features/auth/authSlice';
import { ChatProvider } from '@/features/messaging/components/ChatProvider';
import { useAppSelector } from '@/store/hooks';

/** Everything here requires a signed-in user (guarded in the root layout). */
export default function AppLayout() {
  const user = useAppSelector(selectCurrentUser);
  if (!user) return null;

  return (
    // key: a different account gets a brand new SDK instance and cache.
    <ChatProvider key={user.id} user={user}>
      <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* UIKit fragments render their own headers. */}
        <Stack.Screen name="channel/[channelUrl]/index" options={{ headerShown: false }} />
        <Stack.Screen name="channel/[channelUrl]/settings" options={{ headerShown: false }} />
        <Stack.Screen name="channel/[channelUrl]/members" options={{ headerShown: false }} />
        <Stack.Screen name="channel/[channelUrl]/add-members" options={{ title: 'Add members' }} />
        <Stack.Screen
          name="media/[messageId]"
          options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }}
        />
        <Stack.Screen name="new-group" options={{ title: 'New group', presentation: 'modal' }} />
        <Stack.Screen name="user/[id]" options={{ title: '' }} />
      </Stack>
    </ChatProvider>
  );
}
