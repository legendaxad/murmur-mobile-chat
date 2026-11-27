import { combineReducers, configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';

import { authReducer, signedOut } from '@/features/auth/authSlice';
import { messagingReducer } from '@/features/messaging/messagingSlice';
import { clearChatCache } from '@/lib/sendbird/chatCache';
import { baseApi } from '@/services/api/baseApi';
import { secureStorage } from '@/services/storage/secureStorage';
import { createLogger } from '@/utils/logger';

import { setupNativeListeners } from './nativeListeners';

const log = createLogger('store');

const rootReducer = combineReducers({
  auth: authReducer,
  messaging: messagingReducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** Every sign-out (user action or rejected refresh) wipes credentials, cached API data and the chat cache. */
const listener = createListenerMiddleware();
listener.startListening({
  actionCreator: signedOut,
  effect: async (_action, api) => {
    api.dispatch(baseApi.util.resetApiState());
    await Promise.all([
      secureStorage.clearRefreshToken().catch((e: unknown) => log.error('clear refresh token failed', { e })),
      clearChatCache().catch((e: unknown) => log.error('clear chat cache failed', { e })),
    ]);
  },
});

export function makeStore(preloadedState?: Partial<RootState>) {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (gDM) => gDM().prepend(listener.middleware).concat(baseApi.middleware),
  });
  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];

let appStore: AppStore | null = null;

/** The app's single store, created on first use. Tests build their own with makeStore(). */
export function getStore(): AppStore {
  if (!appStore) {
    appStore = makeStore();
    setupListeners(appStore.dispatch, setupNativeListeners);
  }
  return appStore;
}
