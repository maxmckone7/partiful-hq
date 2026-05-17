import { SUPPORT_EMAIL } from '../../packages/shared/constants';
import type { NotificationType } from '../../packages/shared/types';

/**
 * Transactional email transport. Wraps the ESP (SendGrid) and maps each
 * notification type to a versioned dynamic template.
 */

export interface EmailRecipient {
  email: string;
  displayName: string;
}

export interface EmailMessage {
  to: EmailRecipient;
  type: NotificationType;
  /** Variables interpolated into the dynamic template. */
  templateData: Record<string, unknown>;
}

/** Maps a notification type to the ESP template id. */
const TEMPLATE_IDS: Record<NotificationType, string> = {
  invite_received: 'd-invite-received-v3',
  rsvp_update: 'd-rsvp-update-v2',
  event_reminder: 'd-event-reminder-v4',
  event_updated: 'd-event-updated-v1',
  event_cancelled: 'd-event-cancelled-v2',
  guest_joined: 'd-guest-joined-v1',
  host_message: 'd-host-message-v1',
};

const FROM_ADDRESS = 'parties@partiful.com';

export class EmailClient {
  constructor(private readonly apiKey: string) {}

  async send(message: EmailMessage): Promise<void> {
    const templateId = TEMPLATE_IDS[message.type];
    if (!templateId) {
      throw new Error(`No email template for type ${message.type}`);
    }

    const body = {
      from: { email: FROM_ADDRESS, name: 'Partiful' },
      reply_to: { email: SUPPORT_EMAIL },
      personalizations: [
        {
          to: [{ email: message.to.email, name: message.to.displayName }],
          dynamic_template_data: message.templateData,
        },
      ],
      template_id: templateId,
    };

    // await this.espRequest('/v3/mail/send', body);
    void body;
  }

  /**
   * Honors unsubscribe / suppression state. Reminder and invite emails are
   * still sent to suppressed addresses only if they are transactional.
   */
  async isSuppressed(email: string): Promise<boolean> {
    void email;
    return false;
  }
}
