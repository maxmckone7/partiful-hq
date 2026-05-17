import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { EventCard } from '../components/EventCard';
import { API_BASE_URL } from '../../../packages/shared/constants';
import type { Event } from '../../../packages/shared/types';

interface HomePageProps {
  events: Event[];
}

/**
 * Public landing / discovery page. Lists currently public events. Logged-in
 * users get redirected to their personal feed by the auth middleware.
 */
export default function HomePage({ events }: HomePageProps): JSX.Element {
  return (
    <>
      <Head>
        <title>Partiful — Throw a party people show up to</title>
      </Head>

      <main className="home">
        <section className="home__hero">
          <h1>Throw a party people actually show up to.</h1>
          <p>Create an event, send the link, watch the RSVPs roll in.</p>
        </section>

        <section className="home__feed">
          <h2>Happening soon</h2>
          <div className="home__grid">
            {events.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<HomePageProps> = async () => {
  // TODO(web): cache this at the edge — the public feed changes slowly.
  const res = await fetch(`${API_BASE_URL}/events/public`);
  const events = res.ok ? ((await res.json()) as Event[]) : [];
  return { props: { events } };
};
