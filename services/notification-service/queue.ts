import type { NotificationChannel, NotificationType } from '../../packages/shared/types';

/**
 * Notification job queue abstraction.
 *
 * Backed by SQS in production; the in-memory implementation here is used by
 * local dev and the integration test suite.
 */

export interface NotificationJob {
  id: string;
  userId: string;
  type: NotificationType;
  channel: NotificationChannel;
  eventId: string | null;
  payload: Record<string, unknown>;
  /** Unix ms timestamp; jobs are not delivered before this time. */
  notBefore: number;
  attempts: number;
}

export interface QueueDriver {
  enqueue(job: NotificationJob): Promise<void>;
  /** Long-polls for the next batch of due jobs. */
  poll(maxJobs: number): Promise<NotificationJob[]>;
  ack(jobId: string): Promise<void>;
  /** Returns the job to the queue with backoff applied. */
  retry(job: NotificationJob): Promise<void>;
}

const MAX_ATTEMPTS = 5;
const BASE_BACKOFF_MS = 30_000;

/** Exponential backoff with full jitter. */
export function nextRetryDelay(attempts: number): number {
  const ceiling = BASE_BACKOFF_MS * 2 ** attempts;
  return Math.floor(Math.random() * ceiling);
}

export function hasExhaustedRetries(job: NotificationJob): boolean {
  return job.attempts >= MAX_ATTEMPTS;
}

/** In-memory queue driver — NOT for production use. */
export class InMemoryQueue implements QueueDriver {
  private jobs: NotificationJob[] = [];

  async enqueue(job: NotificationJob): Promise<void> {
    this.jobs.push(job);
  }

  async poll(maxJobs: number): Promise<NotificationJob[]> {
    const now = Date.now();
    const due = this.jobs
      .filter((j) => j.notBefore <= now)
      .slice(0, maxJobs);
    this.jobs = this.jobs.filter((j) => !due.includes(j));
    return due;
  }

  async ack(jobId: string): Promise<void> {
    // No-op: polled jobs are already removed from the in-memory queue.
    void jobId;
  }

  async retry(job: NotificationJob): Promise<void> {
    if (hasExhaustedRetries(job)) {
      // TODO(notif): route exhausted jobs to the dead-letter queue.
      return;
    }
    await this.enqueue({
      ...job,
      attempts: job.attempts + 1,
      notBefore: Date.now() + nextRetryDelay(job.attempts),
    });
  }
}
