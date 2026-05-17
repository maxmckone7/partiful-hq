import type { Event, Guest, RSVPStatus } from '../../packages/shared/types';

/**
 * RSVP confirmation logic — runs after a guest's status is persisted and
 * decides what side effects (notifications, waitlist promotion) should fire.
 */

export interface ConfirmationOutcome {
  /** Confirmation to send to the responding guest. */
  notifyGuest: boolean;
  /** Whether the host should be told about this RSVP. */
  notifyHost: boolean;
  /** Set when the guest could not be seated and was waitlisted instead. */
  waitlisted: boolean;
  /** Guest ids promoted off the waitlist as a side effect. */
  promotedFromWaitlist: string[];
}

/**
 * Decide the side effects of an RSVP transition.
 *
 * Hosts are only notified for "going" responses to avoid notification spam
 * on large events — maybe/not-going changes are visible on the guest list.
 */
export function resolveConfirmation(
  event: Event,
  previousStatus: RSVPStatus | null,
  nextStatus: RSVPStatus,
  seated: boolean,
): ConfirmationOutcome {
  const becameGoing = nextStatus === 'going' && previousStatus !== 'going';

  return {
    notifyGuest: true,
    notifyHost: becameGoing && seated,
    waitlisted: nextStatus === 'going' && !seated,
    promotedFromWaitlist: [],
  };
}

/**
 * When a "going" guest withdraws, pick the next waitlisted guests (FIFO by
 * invite time) to promote into the freed-up capacity.
 */
export function selectWaitlistPromotions(
  waitlist: Guest[],
  freedSeats: number,
): Guest[] {
  if (freedSeats <= 0) return [];
  return [...waitlist]
    .sort((a, b) => a.invitedAt.localeCompare(b.invitedAt))
    .slice(0, freedSeats);
}

/** Human-readable confirmation message shown after a successful RSVP. */
export function confirmationMessage(
  event: Event,
  status: RSVPStatus,
  waitlisted: boolean,
): string {
  if (waitlisted) {
    return `${event.title} is full — you're on the waitlist and we'll let you know if a spot opens up.`;
  }
  switch (status) {
    case 'going':
      return `You're going to ${event.title}! See you there.`;
    case 'maybe':
      return `Marked as maybe for ${event.title}.`;
    case 'not_going':
      return `No worries — we let the host know you can't make ${event.title}.`;
    default:
      return `RSVP updated for ${event.title}.`;
  }
}
