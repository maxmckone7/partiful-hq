import { MAX_PLUS_ONES } from '../../packages/shared/constants';
import type {
  Event,
  Guest,
  GuestCounts,
  RSVPStatus,
} from '../../packages/shared/types';
import {
  confirmationMessage,
  resolveConfirmation,
  selectWaitlistPromotions,
} from './confirmation';
import { applyStatusChange, isAtCapacity } from './guestList';

/**
 * rsvp-service entrypoint.
 *
 * Owns the guest table and the denormalized guest counts on events. All RSVP
 * mutations flow through `submitRSVP` so capacity and counts stay consistent.
 */

export interface RSVPRepository {
  getEvent(eventId: string): Promise<Event | null>;
  getGuest(eventId: string, userId: string): Promise<Guest | null>;
  upsertGuest(guest: Guest): Promise<Guest>;
  listWaitlist(eventId: string): Promise<Guest[]>;
  saveGuestCounts(eventId: string, counts: GuestCounts): Promise<void>;
}

export interface SubmitRSVPCommand {
  eventId: string;
  userId: string;
  status: RSVPStatus;
  plusOnes: number;
  note: string | null;
}

export interface SubmitRSVPResult {
  guest: Guest;
  message: string;
  waitlisted: boolean;
}

export class RSVPService {
  constructor(private readonly repo: RSVPRepository) {}

  /** Apply an RSVP, enforcing capacity and keeping counts in sync. */
  async submitRSVP(cmd: SubmitRSVPCommand): Promise<SubmitRSVPResult> {
    if (cmd.plusOnes < 0 || cmd.plusOnes > MAX_PLUS_ONES) {
      throw new RSVPValidationError(`plusOnes must be 0–${MAX_PLUS_ONES}`);
    }

    const event = await this.repo.getEvent(cmd.eventId);
    if (!event) throw new RSVPValidationError('Event not found');
    if (event.status !== 'published') {
      throw new RSVPValidationError('Event is not accepting RSVPs');
    }

    const existing = await this.repo.getGuest(cmd.eventId, cmd.userId);
    const previousStatus = existing?.status ?? null;

    const wouldExceed =
      cmd.status === 'going' &&
      isAtCapacity(event.guestCounts, event.capacity, cmd.plusOnes + 1);
    const seated = !wouldExceed;

    const guest = await this.repo.upsertGuest({
      id: existing?.id ?? crypto.randomUUID(),
      eventId: cmd.eventId,
      user: existing?.user ?? (await this.resolveUser(cmd.userId)),
      status: seated ? cmd.status : 'pending',
      plusOnes: cmd.plusOnes,
      note: cmd.note,
      respondedAt: new Date().toISOString(),
      invitedAt: existing?.invitedAt ?? new Date().toISOString(),
    });

    if (seated) {
      const counts = applyStatusChange(
        event.guestCounts,
        previousStatus,
        cmd.status,
        cmd.plusOnes,
      );
      await this.repo.saveGuestCounts(cmd.eventId, counts);
    }

    const outcome = resolveConfirmation(event, previousStatus, cmd.status, seated);

    return {
      guest,
      waitlisted: outcome.waitlisted,
      message: confirmationMessage(event, cmd.status, outcome.waitlisted),
    };
  }

  /** Withdraw an RSVP and promote waitlisted guests into freed capacity. */
  async withdrawRSVP(eventId: string, userId: string): Promise<void> {
    const event = await this.repo.getEvent(eventId);
    const guest = event && (await this.repo.getGuest(eventId, userId));
    if (!event || !guest) return;

    const freedSeats = guest.status === 'going' ? 1 + guest.plusOnes : 0;
    const counts = applyStatusChange(
      event.guestCounts,
      guest.status,
      'not_going',
      guest.plusOnes,
    );
    await this.repo.saveGuestCounts(eventId, counts);

    if (freedSeats > 0) {
      const waitlist = await this.repo.listWaitlist(eventId);
      const promoted = selectWaitlistPromotions(waitlist, freedSeats);
      // TODO(rsvp): emit guest_joined notifications for promoted guests.
      void promoted;
    }
  }

  private async resolveUser(userId: string): Promise<Guest['user']> {
    // Real impl calls the user-service; stubbed for the service skeleton.
    return {
      id: userId,
      displayName: 'Unknown',
      username: 'unknown',
      avatarUrl: null,
      phoneNumber: null,
      email: null,
      createdAt: new Date().toISOString(),
    };
  }
}

export class RSVPValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RSVPValidationError';
  }
}
