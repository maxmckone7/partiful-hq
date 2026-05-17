import type { GuestCounts, RSVPStatus } from '../../packages/shared/types';

/**
 * Guest list aggregation helpers for the rsvp-service.
 *
 * The events table stores denormalized `guestCounts`; this module owns the
 * logic that keeps those counts correct as RSVPs change.
 */

export interface GuestRecord {
  userId: string;
  status: RSVPStatus;
  plusOnes: number;
}

const EMPTY_COUNTS: GuestCounts = {
  going: 0,
  maybe: 0,
  notGoing: 0,
  pending: 0,
};

/** Recompute counts from scratch — used by the nightly reconciliation job. */
export function tallyGuestCounts(guests: GuestRecord[]): GuestCounts {
  return guests.reduce<GuestCounts>((acc, guest) => {
    switch (guest.status) {
      case 'going':
        acc.going += 1 + guest.plusOnes;
        break;
      case 'maybe':
        acc.maybe += 1;
        break;
      case 'not_going':
        acc.notGoing += 1;
        break;
      case 'pending':
        acc.pending += 1;
        break;
    }
    return acc;
  }, { ...EMPTY_COUNTS });
}

/**
 * Incrementally apply a status transition to existing counts. Cheaper than a
 * full recount on the hot RSVP path.
 */
export function applyStatusChange(
  counts: GuestCounts,
  previous: RSVPStatus | null,
  next: RSVPStatus,
  plusOnes: number,
): GuestCounts {
  const updated = { ...counts };
  if (previous) decrement(updated, previous, plusOnes);
  increment(updated, next, plusOnes);
  return updated;
}

/** Total headcount including plus-ones — used for capacity checks. */
export function headcount(counts: GuestCounts): number {
  return counts.going;
}

/** Returns true if accepting `additionalGuests` would exceed capacity. */
export function isAtCapacity(
  counts: GuestCounts,
  capacity: number | null,
  additionalGuests: number,
): boolean {
  if (capacity === null) return false;
  return headcount(counts) + additionalGuests > capacity;
}

function increment(counts: GuestCounts, status: RSVPStatus, plusOnes: number): void {
  if (status === 'going') counts.going += 1 + plusOnes;
  else if (status === 'maybe') counts.maybe += 1;
  else if (status === 'not_going') counts.notGoing += 1;
  else counts.pending += 1;
}

function decrement(counts: GuestCounts, status: RSVPStatus, plusOnes: number): void {
  if (status === 'going') counts.going = Math.max(0, counts.going - 1 - plusOnes);
  else if (status === 'maybe') counts.maybe = Math.max(0, counts.maybe - 1);
  else if (status === 'not_going') counts.notGoing = Math.max(0, counts.notGoing - 1);
  else counts.pending = Math.max(0, counts.pending - 1);
}
