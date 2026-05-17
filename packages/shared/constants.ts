/**
 * Cross-platform constants. Values here are safe to ship to the client —
 * never put secrets in this file.
 */

export const API_BASE_URL = 'https://api.partiful.com/v1';
export const WEB_BASE_URL = 'https://partiful.com';

/** Deep link scheme registered for the iOS/Android apps. */
export const APP_URL_SCHEME = 'partiful://';

export const INVITE_LINK_PREFIX = `${WEB_BASE_URL}/rsvp/`;

/** Maximum plus-ones a single guest can bring without host approval. */
export const MAX_PLUS_ONES = 5;

/** Default page size for paginated list endpoints. */
export const DEFAULT_PAGE_SIZE = 25;

/** Reminder offsets (in hours before start) used by the scheduler. */
export const REMINDER_OFFSETS_HOURS = [24, 2] as const;

export const RSVP_STATUS_LABELS: Record<string, string> = {
  going: "Going",
  maybe: "Maybe",
  not_going: "Can't go",
  pending: 'Invited',
};

export const NOTIFICATION_POLL_INTERVAL_MS = 30_000;

/** Invite tokens expire after this many days by default. */
export const INVITE_TOKEN_TTL_DAYS = 30;

export const SUPPORT_EMAIL = 'help@partiful.com';
