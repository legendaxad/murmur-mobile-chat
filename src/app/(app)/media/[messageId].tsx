import { FileViewer } from '@sendbird/uikit-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState } from '@/components/ui';
import { mediaRegistry } from '@/lib/sendbird/mediaRegistry';
import { goBackOr } from '@/utils/navigation';

/** Full-screen image/video viewer (UIKit FileViewer) for a message parked in the media registry. */
export default function MediaViewerScreen() {
  const { messageId = '' } = useLocalSearchParams<{ messageId: string }>();
  const insets = useSafeAreaInsets();
  // Read once: the entry is removed when the screen closes.
  const [entry] = useState(() => mediaRegistry.get(messageId));

  useEffect(() => () => mediaRegistry.remove(messageId), [messageId]);

  if (!entry) {
    return (
      <EmptyState
        title="Media unavailable"
        message="Open it again from the conversation."
        action={<Button title="Close" variant="secondary" onPress={() => goBackOr('/chats')} />}
      />
    );
  }

  return (
    <FileViewer
      fileMessage={entry.message}
      deleteMessage={entry.deleteMessage}
      onClose={() => goBackOr('/chats')}
      headerTopInset={insets.top}
    />
  );
}
