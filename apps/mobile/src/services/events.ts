import { API_BASE_URL, DEFAULT_PAGE_SIZE } from '../../../../packages/shared/constants';
import type {
  Event,
  EventVisibility,
  Paginated,
  UUID,
} from '../../../../packages/shared/types';
import { authHeader } from './auth';

/**
 * Event CRUD service for the mobile app. Wraps the /events REST surface.
 */

export interface CreateEventInput {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  locationLabel: string;
  visibility: EventVisibility;
  capacity: number | null;
  coverImageUrl: string | null;
}

export type UpdateEventInput = Partial<CreateEventInput>;

/** Fetch the feed of events the current user hosts or is invited to. */
export async function listMyEvents(
  cursor?: string,
): Promise<Paginated<Event>> {
  const params = new URLSearchParams({ limit: String(DEFAULT_PAGE_SIZE) });
  if (cursor) params.set('cursor', cursor);

  const res = await fetch(`${API_BASE_URL}/events?${params.toString()}`, {
    headers: authHeader(),
  });
  return (await res.json()) as Paginated<Event>;
}

export async function getEvent(eventId: UUID): Promise<Event> {
  const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
    headers: authHeader(),
  });

  if (res.status === 404) {
    throw new EventNotFoundError(eventId);
  }
  return (await res.json()) as Event;
}

export async function createEvent(input: CreateEventInput): Promise<Event> {
  const res = await fetch(`${API_BASE_URL}/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify(input),
  });
  return (await res.json()) as Event;
}

export async function updateEvent(
  eventId: UUID,
  input: UpdateEventInput,
): Promise<Event> {
  const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: JSON.stringify(input),
  });
  return (await res.json()) as Event;
}

/** Cancels an event and triggers cancellation notifications to all guests. */
export async function cancelEvent(eventId: UUID): Promise<void> {
  await fetch(`${API_BASE_URL}/events/${eventId}/cancel`, {
    method: 'POST',
    headers: authHeader(),
  });
}

export class EventNotFoundError extends Error {
  constructor(public readonly eventId: UUID) {
    super(`Event ${eventId} not found`);
    this.name = 'EventNotFoundError';
  }
}
