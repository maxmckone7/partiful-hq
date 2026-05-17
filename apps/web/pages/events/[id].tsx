import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { InviteLink } from '../../components/InviteLink';
import { API_BASE_URL } from '../../../../packages/shared/constants';
import type { Event, Guest } from '../../../../packages/shared/types';

interface EventPageProps {
  event: Event | null;
  guests: Guest[];
  /** Present only when the viewer is the host. */
  inviteToken: string | null;
}

/**
 * Public event page. Server-rendered so invite links unfurl nicely in
 * iMessage / Slack with proper Open Graph tags.
 */
export default function EventPage({
  event,
  guests,
  inviteToken,
}: EventPageProps): JSX.Element {
  if (!event) {
    return <main className="event-page">This event no longer exists.</main>;
  }

  return (
    <>
      <Head>
        <title>{event.title} — Partiful</title>
        <meta property="og:title" content={event.title} />
        <meta property="og:description" content={event.description} />
        {event.coverImageUrl && (
          <meta property="og:image" content={event.coverImageUrl} />
        )}
      </Head>

      <main className="event-page">
        {event.coverImageUrl && (
          <img
            className="event-page__cover"
            src={event.coverImageUrl}
            alt={event.title}
          />
        )}

        <h1>{event.title}</h1>
        <p className="event-page__meta">{formatDate(event.startsAt)}</p>
        <p className="event-page__description">{event.description}</p>

        {inviteToken && (
          <section className="event-page__invite">
            <h2>Invite friends</h2>
            <InviteLink token={inviteToken} eventTitle={event.title} />
          </section>
        )}

        <section className="event-page__guests">
          <h2>{event.guestCounts.going} going</h2>
          <ul>
            {guests.map((g) => (
              <li key={g.id}>{g.user.displayName}</li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const getServerSideProps: GetServerSideProps<EventPageProps> = async (
  ctx,
) => {
  const { id } = ctx.params as { id: string };

  const res = await fetch(`${API_BASE_URL}/events/${id}`);
  if (!res.ok) {
    return { props: { event: null, guests: [], inviteToken: null } };
  }

  const event = (await res.json()) as Event;
  return { props: { event, guests: [], inviteToken: null } };
};
