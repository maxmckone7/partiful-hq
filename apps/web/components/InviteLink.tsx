import { useState } from 'react';
import { INVITE_LINK_PREFIX } from '../../../packages/shared/constants';

interface InviteLinkProps {
  token: string;
  /** Optional event title used for the native share payload. */
  eventTitle?: string;
}

/**
 * Copy-to-clipboard invite link widget shown on the host's event page.
 * Falls back to a plain copy button when the Web Share API is unavailable.
 */
export function InviteLink({ token, eventTitle }: InviteLinkProps): JSX.Element {
  const [copied, setCopied] = useState(false);
  const url = `${INVITE_LINK_PREFIX}${encodeURIComponent(token)}`;

  async function handleCopy(): Promise<void> {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleShare(): Promise<void> {
    if (!navigator.share) {
      await handleCopy();
      return;
    }
    await navigator.share({
      title: eventTitle ?? 'You’re invited',
      text: 'RSVP to my event on Partiful',
      url,
    });
  }

  return (
    <div className="invite-link">
      <input className="invite-link__url" readOnly value={url} />
      <button className="invite-link__copy" onClick={handleCopy}>
        {copied ? 'Copied!' : 'Copy'}
      </button>
      <button className="invite-link__share" onClick={handleShare}>
        Share
      </button>
    </div>
  );
}
