import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { useState } from 'react';
import { RSVP_STATUS_LABELS } from '../../../../packages/shared/constants';
import { API_BASE_URL } from '../../../../packages/shared/constants';
import type { Event, RSVPStatus } from '../../../../packages/shared/types';

interface RSVPPageProps {
  token: string;
  event: Event | null;
}

const CHOICES: RSVPStatus[] = ['going', 'maybe', 'not_going'];

/**
 * Web RSVP flow reached by opening an invite link. Works without an account —
 * guests confirm with just a name, and can optionally claim the RSVP later
 * by signing into the app.
 */
export default function RSVPPage({ token, event }: RSVPPageProps): JSX.Element {
  const [name, setName] = useState('');
  const [status, setStatus] = useState<RSVPStatus | null>(null);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(): Promise<void> {
    if (!status || !name.trim()) return;
    await fetch(`${API_BASE_URL}/invites/${token}/rsvp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: name.trim(), status }),
    });
    setSubmitted(true);
  }

  if (!event) {
    return (
      <main className="rsvp-page">
        <p>This invite link has expired or is no longer valid.</p>
      </main>
    );
  }

  return (
    <>
      <Head>
        <title>RSVP — {event.title}</title>
      </Head>

      <main className="rsvp-page">
        <h1>{event.title}</h1>
        <p className="rsvp-page__meta">
          {new Date(event.startsAt).toLocaleString()}
        </p>

        {submitted ? (
          <p className="rsvp-page__thanks">
            Thanks{name ? `, ${name}` : ''} — your RSVP is in!
          </p>
        ) : (
          <div className="rsvp-page__form">
            <label>
              Your name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="First & last"
              />
            </label>

            <div className="rsvp-page__choices">
              {CHOICES.map((choice) => (
                <button
                  key={choice}
                  className={status === choice ? 'is-active' : ''}
                  onClick={() => setStatus(choice)}
                >
                  {RSVP_STATUS_LABELS[choice]}
                </button>
              ))}
            </div>

            <button
              className="rsvp-page__submit"
              disabled={!status || !name.trim()}
              onClick={handleSubmit}
            >
              Send RSVP
            </button>
          </div>
        )}
      </main>
    </>
  );
}

export const getServerSideProps: GetServerSideProps<RSVPPageProps> = async (
  ctx,
) => {
  const { token } = ctx.params as { token: string };

  const res = await fetch(`${API_BASE_URL}/invites/${token}`);
  const event = res.ok ? ((await res.json()) as Event) : null;
  return { props: { token, event } };
};
