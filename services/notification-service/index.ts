import { REMINDER_OFFSETS_HOURS } from '../../packages/shared/constants';
import type {
  AppNotification,
  NotificationChannel,
  NotificationType,
} from '../../packages/shared/types';
import { EmailClient } from './email';
import { APNsClient, shouldUnregisterDevice } from './ios-push';
import {
  InMemoryQueue,
  type NotificationJob,
  type QueueDriver,
} from './queue';

/**
 * notification-service entrypoint.
 *
 * Responsibilities:
 *   - expose an internal API for other services to fan out notifications
 *   - run a worker loop that drains the queue and delivers via APNs / email
 *   - schedule event reminders ahead of time
 */

export interface NotificationServiceDeps {
  queue: QueueDriver;
  apns: APNsClient;
  email: EmailClient;
}

export interface DispatchRequest {
  userId: string;
  type: NotificationType;
  eventId: string | null;
  channels: NotificationChannel[];
  payload: Record<string, unknown>;
}

const POLL_BATCH_SIZE = 25;

export class NotificationService {
  constructor(private readonly deps: NotificationServiceDeps) {}

  /** Fan a notification out across the requested channels. */
  async dispatch(req: DispatchRequest): Promise<void> {
    for (const channel of req.channels) {
      await this.deps.queue.enqueue({
        id: crypto.randomUUID(),
        userId: req.userId,
        type: req.type,
        channel,
        eventId: req.eventId,
        payload: req.payload,
        notBefore: Date.now(),
        attempts: 0,
      });
    }
  }

  /** Schedule reminder jobs for an event at each configured offset. */
  async scheduleEventReminders(
    eventId: string,
    startsAt: string,
    guestIds: string[],
  ): Promise<void> {
    const startMs = new Date(startsAt).getTime();
    for (const offsetHours of REMINDER_OFFSETS_HOURS) {
      const notBefore = startMs - offsetHours * 3600_000;
      if (notBefore <= Date.now()) continue;

      for (const userId of guestIds) {
        await this.deps.queue.enqueue({
          id: crypto.randomUUID(),
          userId,
          type: 'event_reminder',
          channel: 'push',
          eventId,
          payload: { offsetHours },
          notBefore,
          attempts: 0,
        });
      }
    }
  }

  /** Worker loop body — call repeatedly from the service runner. */
  async drainOnce(): Promise<number> {
    const jobs = await this.deps.queue.poll(POLL_BATCH_SIZE);
    await Promise.all(jobs.map((job) => this.deliver(job)));
    return jobs.length;
  }

  private async deliver(job: NotificationJob): Promise<void> {
    try {
      if (job.channel === 'push') {
        await this.deliverPush(job);
      } else if (job.channel === 'email') {
        await this.deliverEmail(job);
      }
      await this.deps.queue.ack(job.id);
    } catch {
      await this.deps.queue.retry(job);
    }
  }

  private async deliverPush(job: NotificationJob): Promise<void> {
    const { title, body } = renderCopy(job.type, job.payload);
    const result = await this.deps.apns.send({
      deviceToken: String(job.payload.deviceToken ?? ''),
      title,
      body,
      data: { type: job.type, eventId: job.eventId, deepLink: null },
    });

    if (!result.ok && shouldUnregisterDevice(result.reason)) {
      // TODO(notif): remove the stale device token from the users table.
    }
  }

  private async deliverEmail(job: NotificationJob): Promise<void> {
    await this.deps.email.send({
      to: {
        email: String(job.payload.email ?? ''),
        displayName: String(job.payload.displayName ?? ''),
      },
      type: job.type,
      templateData: job.payload,
    });
  }
}

/** Maps a notification type + payload to user-facing copy. */
export function renderCopy(
  type: NotificationType,
  payload: Record<string, unknown>,
): Pick<AppNotification, 'title' | 'body'> {
  const eventTitle = String(payload.eventTitle ?? 'your event');
  switch (type) {
    case 'invite_received':
      return { title: "You're invited!", body: `Tap to RSVP to ${eventTitle}.` };
    case 'rsvp_update':
      return { title: 'New RSVP', body: `Someone responded to ${eventTitle}.` };
    case 'event_reminder':
      return { title: 'Starting soon', body: `${eventTitle} is coming up.` };
    case 'event_cancelled':
      return { title: 'Event cancelled', body: `${eventTitle} was called off.` };
    default:
      return { title: 'Partiful', body: `Update for ${eventTitle}.` };
  }
}

/** Wire up the service with default (in-memory) dependencies for local dev. */
export function createLocalService(): NotificationService {
  return new NotificationService({
    queue: new InMemoryQueue(),
    apns: new APNsClient({
      keyId: process.env.APNS_KEY_ID ?? '',
      teamId: process.env.APNS_TEAM_ID ?? '',
      bundleId: 'com.partiful.app',
      signingKeyPath: process.env.APNS_KEY_PATH ?? '',
      production: false,
    }),
    email: new EmailClient(process.env.SENDGRID_API_KEY ?? ''),
  });
}
