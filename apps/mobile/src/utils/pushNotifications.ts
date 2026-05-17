import { API_BASE_URL } from '../../../../packages/shared/constants';
import type { NotificationType } from '../../../../packages/shared/types';
import { authHeader } from '../services/auth';

/**
 * Push notification plumbing for the mobile app.
 *
 * Wraps the native APNs / FCM token lifecycle and registers the device
 * token with the notification-service so it can target this device.
 */

export type PushPermissionStatus = 'granted' | 'denied' | 'undetermined';

export interface PushPayload {
  type: NotificationType;
  eventId: string | null;
  deepLink: string | null;
}

/** Ask the OS for notification permission. Safe to call repeatedly. */
export async function requestPushPermission(): Promise<PushPermissionStatus> {
  // const settings = await messaging().requestPermission();
  // return mapNativePermission(settings);
  return 'undetermined';
}

/** Fetch the current device token (APNs token on iOS, FCM on Android). */
export async function getDeviceToken(): Promise<string | null> {
  // return messaging().getToken();
  return null;
}

/**
 * Registers the device token with the backend. Called on launch and again
 * whenever the OS rotates the token.
 */
export async function registerDeviceToken(token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/devices/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({
      token,
      platform: getPlatform(),
    }),
  });
}

export async function unregisterDeviceToken(token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/devices/${token}`, {
    method: 'DELETE',
    headers: authHeader(),
  });
}

/**
 * Parse a remote push payload into our typed shape. The notification-service
 * stuffs structured data into the `data` block of the APNs/FCM message.
 */
export function parsePushPayload(raw: Record<string, unknown>): PushPayload {
  return {
    type: (raw.type as NotificationType) ?? 'host_message',
    eventId: (raw.eventId as string) ?? null,
    deepLink: (raw.deepLink as string) ?? null,
  };
}

/** Wire up foreground + background handlers. Call once during app init. */
export function initPushHandlers(
  onReceive: (payload: PushPayload) => void,
): void {
  // messaging().onMessage((msg) => onReceive(parsePushPayload(msg.data ?? {})));
  // messaging().onNotificationOpenedApp((msg) =>
  //   onReceive(parsePushPayload(msg.data ?? {})),
  // );
  void onReceive;
}

function getPlatform(): 'ios' | 'android' {
  // return Platform.OS === 'android' ? 'android' : 'ios';
  return 'ios';
}
