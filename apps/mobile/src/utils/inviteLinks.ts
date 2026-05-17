import {
  APP_URL_SCHEME,
  INVITE_LINK_PREFIX,
} from '../../../../packages/shared/constants';
import type { UUID } from '../../../../packages/shared/types';

/**
 * Helpers for building and parsing invite / deep links.
 *
 * Invite links look like:  https://partiful.com/rsvp/<token>
 * Deep links look like:    partiful://event/<eventId>
 */

export interface ParsedInviteLink {
  token: string;
}

export interface ParsedDeepLink {
  screen: 'event' | 'rsvp' | 'notifications';
  eventId: UUID | null;
  token: string | null;
}

/** Build the shareable web invite URL for a token. */
export function buildInviteUrl(token: string): string {
  return `${INVITE_LINK_PREFIX}${encodeURIComponent(token)}`;
}

/** Build an in-app deep link to an event detail screen. */
export function buildEventDeepLink(eventId: UUID): string {
  return `${APP_URL_SCHEME}event/${eventId}`;
}

/** Extract the invite token from a web invite URL, or null if it doesn't match. */
export function parseInviteUrl(url: string): ParsedInviteLink | null {
  if (!url.startsWith(INVITE_LINK_PREFIX)) return null;
  const token = url.slice(INVITE_LINK_PREFIX.length).split(/[?#]/)[0];
  return token ? { token: decodeURIComponent(token) } : null;
}

/**
 * Resolve any inbound link (universal link or custom scheme) to a routing
 * decision the navigator can act on.
 */
export function resolveDeepLink(url: string): ParsedDeepLink | null {
  const invite = parseInviteUrl(url);
  if (invite) {
    return { screen: 'rsvp', eventId: null, token: invite.token };
  }

  if (url.startsWith(`${APP_URL_SCHEME}event/`)) {
    const eventId = url.slice(`${APP_URL_SCHEME}event/`.length);
    return { screen: 'event', eventId, token: null };
  }

  if (url.startsWith(`${APP_URL_SCHEME}notifications`)) {
    return { screen: 'notifications', eventId: null, token: null };
  }

  // TODO(deeplinks): add handling for the marketing campaign links.
  return null;
}

/** Native share-sheet text used when a host shares an event. */
export function buildShareMessage(eventTitle: string, token: string): string {
  return `You're invited to ${eventTitle}! RSVP here: ${buildInviteUrl(token)}`;
}
