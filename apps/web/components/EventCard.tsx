import Link from 'next/link';
import type { Event } from '../../../packages/shared/types';

interface EventCardProps {
  event: Event;
}

/**
 * Web event card. Mirrors the mobile EventCard but renders to DOM and links
 * through to the event detail page.
 */
export function EventCard({ event }: EventCardProps): JSX.Element {
  return (
    <Link href={`/events/${event.id}`} className="event-card">
      <div
        className="event-card__cover"
        style={{
          backgroundImage: event.coverImageUrl
            ? `url(${event.coverImageUrl})`
            : undefined,
        }}
      />
      <div className="event-card__body">
        <h3 className="event-card__title">{event.title}</h3>
        <p className="event-card__meta">{formatEventDate(event.startsAt)}</p>
        <p className="event-card__meta">
          {event.location.isHidden ? 'Location hidden' : event.location.label}
        </p>
        <p className="event-card__going">{event.guestCounts.going} going</p>
      </div>
    </Link>
  );
}

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
