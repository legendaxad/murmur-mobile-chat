import * as Notifications from 'expo-notifications';

/**
 * Remote push is NOT set up: the backend has no device-token endpoint, and Sendbird push needs APNs/FCM
 * credentials in the Sendbird dashboard (see docs/push-notifications.md). This module only decides how
 * notifications are presented while the app is in the foreground, so enabling push later is one step.
 * It never requests permission on its own.
 */
export function configureForegroundNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Ask for permission only from an explicit user action (never at launch). */
export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}
