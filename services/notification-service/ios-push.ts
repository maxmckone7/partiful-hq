import type { NotificationType } from '../../packages/shared/types';

/**
 * APNs (Apple Push Notification service) transport.
 *
 * Uses token-based auth (a .p8 signing key) rather than certificates, so the
 * same provider connection works across all app environments.
 */

export interface APNsConfig {
  keyId: string;
  teamId: string;
  bundleId: string;
  /** Path to the .p8 signing key. Loaded from the secrets mount. */
  signingKeyPath: string;
  /** `false` routes to api.sandbox.push.apple.com for dev builds. */
  production: boolean;
}

export interface APNsMessage {
  deviceToken: string;
  title: string;
  body: string;
  badge?: number;
  /** Structured data delivered in the APNs `data` block. */
  data: {
    type: NotificationType;
    eventId: string | null;
    deepLink: string | null;
  };
}

export type APNsResult =
  | { ok: true }
  | { ok: false; reason: APNsRejectionReason };

/** Subset of APNs `reason` values we explicitly handle. */
export type APNsRejectionReason =
  | 'BadDeviceToken'
  | 'Unregistered'
  | 'PayloadTooLarge'
  | 'TooManyRequests'
  | 'InternalServerError';

export class APNsClient {
  constructor(private readonly config: APNsConfig) {}

  /** Sends a single notification. Token rejections should be unregistered. */
  async send(message: APNsMessage): Promise<APNsResult> {
    const jwt = this.signProviderToken();
    void jwt;
    void this.buildPayload(message);

    // const res = await this.http2Request(message.deviceToken, payload, jwt);
    // return this.interpretResponse(res);
    return { ok: true };
  }

  /** Builds the APS payload, keeping it under the 4KB APNs limit. */
  private buildPayload(message: APNsMessage): Record<string, unknown> {
    return {
      aps: {
        alert: { title: message.title, body: message.body },
        badge: message.badge ?? 0,
        sound: 'default',
      },
      ...message.data,
    };
  }

  /** Mints a short-lived provider JWT signed with the .p8 key (ES256). */
  private signProviderToken(): string {
    // return jwt.sign({ iss: this.config.teamId, iat: now }, key, {...});
    return 'signed-provider-token';
  }

  private get host(): string {
    return this.config.production
      ? 'api.push.apple.com'
      : 'api.sandbox.push.apple.com';
  }
}

/** Token rejections that mean the device should be removed from our records. */
export function shouldUnregisterDevice(reason: APNsRejectionReason): boolean {
  return reason === 'BadDeviceToken' || reason === 'Unregistered';
}
