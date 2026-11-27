import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import { signedOut } from '@/features/auth/authSlice';

/**
 * Serializable facts about the chat connection. The Sendbird SDK instance, channels and messages are
 * owned by Sendbird UIKit and never stored here.
 */
export type ChatConnectionStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error';

export interface MessagingState {
  status: ChatConnectionStatus;
  error: string | null;
  totalUnread: number;
}

const initialState: MessagingState = { status: 'idle', error: null, totalUnread: 0 };

const messagingSlice = createSlice({
  name: 'messaging',
  initialState,
  reducers: {
    connectionChanged(state, action: PayloadAction<{ status: ChatConnectionStatus; error?: string | null }>) {
      state.status = action.payload.status;
      state.error = action.payload.error ?? null;
    },
    totalUnreadChanged(state, action: PayloadAction<number>) {
      state.totalUnread = Math.max(0, action.payload);
    },
    messagingReset: () => initialState,
  },
  extraReducers: (b) => b.addCase(signedOut, () => initialState),
});

export const { connectionChanged, totalUnreadChanged, messagingReset } = messagingSlice.actions;
export const messagingReducer = messagingSlice.reducer;

type WithMessaging = { messaging: MessagingState };
export const selectChatStatus = (s: WithMessaging) => s.messaging.status;
export const selectChatError = (s: WithMessaging) => s.messaging.error;
export const selectTotalUnread = (s: WithMessaging) => s.messaging.totalUnread;
