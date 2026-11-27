import { useSendbirdChat } from '@sendbird/uikit-react-native';
import type { ReactNode } from 'react';

import { ErrorState, LoadingState } from '@/components/ui';
import { useAppSelector } from '@/store/hooks';

import { selectChatError, selectChatStatus } from '../messagingSlice';
import { useChatControls } from './ChatProvider';

/** Renders chat UI only once UIKit has a current user; otherwise a loading or retryable error state. */
export function ChatGate({ children }: { children: ReactNode }) {
  const { currentUser } = useSendbirdChat();
  const status = useAppSelector(selectChatStatus);
  const error = useAppSelector(selectChatError);
  const { retry } = useChatControls();

  if (currentUser) return <>{children}</>;
  if (status === 'error') return <ErrorState message={error ?? "Couldn't connect to chat."} onRetry={retry} />;
  return <LoadingState label="Connecting to chat" />;
}
