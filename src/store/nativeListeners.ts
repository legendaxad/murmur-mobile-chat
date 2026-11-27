import NetInfo from '@react-native-community/netinfo';
import type { setupListeners } from '@reduxjs/toolkit/query';
import { AppState } from 'react-native';

type CustomHandler = NonNullable<Parameters<typeof setupListeners>[1]>;

/** RTK Query's refetchOnFocus / refetchOnReconnect, driven by AppState and NetInfo instead of the DOM. */
export const setupNativeListeners: CustomHandler = (dispatch, { onFocus, onFocusLost, onOnline, onOffline }) => {
  const appState = AppState.addEventListener('change', (state) => {
    dispatch(state === 'active' ? onFocus() : onFocusLost());
  });

  let online: boolean | null = null;
  const unsubscribeNet = NetInfo.addEventListener((s) => {
    const next = s.isConnected !== false && s.isInternetReachable !== false;
    if (next === online) return;
    online = next;
    dispatch(next ? onOnline() : onOffline());
  });

  return () => {
    appState.remove();
    unsubscribeNet();
  };
};
