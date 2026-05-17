/**
 * Shared domain types used across mobile, web, and backend services.
 *
 * Keep this file framework-agnostic — it is imported by React Native,
 * Next.js, and the Node services, so no DOM or RN-specific imports.
 */

export type UUID = string;
export type ISODateString = string;

export type RSVPStatus = 'going' | 'maybe' | 'not_going' | 'pending';

export type EventVisibility = 'public' | 'unlisted' | 'private';

export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';

export type NotificationChannel = 'push' | 'email' | 'sms';

export type NotificationType =
  | 'invite_received'
  | 'rsvp_update'
  | 'event_reminder'
  | 'event_updated'
  | 'event_cancelled'
  | 'guest_joined'
  | 'host_message';

export interface User {
  id: UUID;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  phoneNumber: string | null;
  email: string | null;
  createdAt: ISODateString;
}

export interface EventLocation {
  label: string;
  address: string | null;
  /** Hidden from non-confirmed guests when the event is private. */
  isHidden: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface Event {
  id: UUID;
  hostId: UUID;
  title: string;
  description: string;
  coverImageUrl: string | null;
  startsAt: ISODateString;
  endsAt: ISODateString | null;
  location: EventLocation;
  visibility: EventVisibility;
  status: EventStatus;
  capacity: number | null;
  /** Denormalized counts kept in sync by the rsvp-service. */
  guestCounts: GuestCounts;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface GuestCounts {
  going: number;
  maybe: number;
  notGoing: number;
  pending: number;
}

export interface Guest {
  id: UUID;
  eventId: UUID;
  user: User;
  status: RSVPStatus;
  plusOnes: number;
  /** Free-text note shown to the host on the guest list. */
  note: string | null;
  respondedAt: ISODateString | null;
  invitedAt: ISODateString;
}

export interface Invite {
  token: string;
  eventId: UUID;
  invitedBy: UUID;
  /** Null for shareable links that are not tied to a single recipient. */
  recipientId: UUID | null;
  maxUses: number | null;
  usedCount: number;
  expiresAt: ISODateString | null;
}

export interface AppNotification {
  id: UUID;
  userId: UUID;
  type: NotificationType;
  eventId: UUID | null;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: ISODateString;
}

export interface AuthSession {
  userId: UUID;
  accessToken: string;
  refreshToken: string;
  expiresAt: ISODateString;
}

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}
