import { API_BASE_URL, MAX_PLUS_ONES } from '../../../../packages/shared/constants';
import type { Guest, RSVPStatus, UUID } from '../../../../packages/shared/types';
import { authHeader } from './auth';

/**
 * RSVP service — talks to the rsvp-service backend through the API gateway.
 */

export interface SubmitRSVPInput {
  eventId: UUID;
  status: RSVPStatus;
  plusOnes?: number;
  note?: string;
}

export async function submitRSVP(input: SubmitRSVPInput): Promise<Guest> {
  const plusOnes = input.plusOnes ?? 0;
  if (plusOnes > MAX_PLUS_ONES) {
    throw new Error(`Plus-ones capped at ${MAX_PLUS_ONES}`);
  }

  const res = await fetch(`${API_BASE_URL}/events/${input.eventId}/rsvp`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify({
      status: input.status,
      plusOnes,
      note: input.note ?? null,
    }),
  });

  if (res.status === 409) {
    // Event is at capacity — surface so the screen can show the waitlist UI.
    throw new EventAtCapacityError(input.eventId);
  }
  return (await res.json()) as Guest;
}

/** Redeem a shareable invite token and create a pending guest record. */
export async function claimInvite(token: string): Promise<Guest> {
  const res = await fetch(`${API_BASE_URL}/invites/${token}/claim`, {
    method: 'POST',
    headers: authHeader(),
  });
  return (await res.json()) as Guest;
}

/** Returns the current user's RSVP for an event, or null if not invited. */
export async function getMyRSVP(eventId: UUID): Promise<Guest | null> {
  const res = await fetch(`${API_BASE_URL}/events/${eventId}/rsvp/me`, {
    headers: authHeader(),
  });
  if (res.status === 404) return null;
  return (await res.json()) as Guest;
}

export async function withdrawRSVP(eventId: UUID): Promise<void> {
  await fetch(`${API_BASE_URL}/events/${eventId}/rsvp`, {
    method: 'DELETE',
    headers: authHeader(),
  });
}

export class EventAtCapacityError extends Error {
  constructor(public readonly eventId: UUID) {
    super('This event is full');
    this.name = 'EventAtCapacityError';
  }
}
