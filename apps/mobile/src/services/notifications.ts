import {
  API_BASE_URL,
  NOTIFICATION_POLL_INTERVAL_MS,
} from '../../../../packages/shared/constants';
import type {
  AppNotification,
  Paginated,
  UUID,
} from '../../../../packages/shared/types';
import { authHeader } from './auth';

/**
 * In-app notification feed service.
 *
 * Push delivery is handled separately in utils/pushNotifications.ts — this
 * module only deals with the persisted notification list shown in-app.
 */

type NotificationListener = (notifications: AppNotification[]) => void;

let pollTimer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<NotificationListener>();

export async function listNotifications(
  cursor?: string,
): Promise<Paginated<AppNotification>> {
  const params = new URLSearchParams();
  if (cursor) params.set('cursor', cursor);

  const res = await fetch(
    `${API_BASE_URL}/notifications?${params.toString()}`,
    { headers: authHeader() },
  );
  return (await res.json()) as Paginated<AppNotification>;
}

export async function getUnreadCount(): Promise<number> {
  const res = await fetch(`${API_BASE_URL}/notifications/unread-count`, {
    headers: authHeader(),
  });
  const body = (await res.json()) as { count: number };
  return body.count;
}

export async function markAsRead(notificationId: UUID): Promise<void> {
  await fetch(`${API_BASE_URL}/notifications/${notificationId}/read`, {
    method: 'POST',
    headers: authHeader(),
  });
}

export async function markAllAsRead(): Promise<void> {
  await fetch(`${API_BASE_URL}/notifications/read-all`, {
    method: 'POST',
    headers: authHeader(),
  });
}

/** Subscribe to feed updates. Starts polling on the first subscriber. */
export function subscribe(listener: NotificationListener): () => void {
  listeners.add(listener);
  if (listeners.size === 1) startPolling();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stopPolling();
  };
}

function startPolling(): void {
  // TODO(notifications): replace polling with the websocket feed once the
  // realtime gateway is rolled out to all regions.
  pollTimer = setInterval(async () => {
    const page = await listNotifications();
    listeners.forEach((l) => l(page.items));
  }, NOTIFICATION_POLL_INTERVAL_MS);
}

function stopPolling(): void {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}
