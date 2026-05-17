import { createPrivateKey, sign as cryptoSign, type KeyObject } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { connect, constants, type ClientHttp2Session } from 'node:http2';

import type { NotificationType } from '../../packages/shared/types';

const {
  HTTP2_HEADER_METHOD,
  HTTP2_HEADER_PATH,
  HTTP2_HEADER_SCHEME,
  HTTP2_HEADER_STATUS,
} = constants;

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

const KNOWN_REJECTION_REASONS: readonly APNsRejectionReason[] = [
  'BadDeviceToken',
  'Unregistered',
  'PayloadTooLarge',
  'TooManyRequests',
  'InternalServerError',
];

/** Base64url, no padding — the encoding JOSE uses for JWT segments. */
function base64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

interface APNsResponse {
  status: number;
  body: string;
}

export class APNsClient {
  /**
   * APNs accepts a provider token for up to an hour and rejects refreshes
   * more frequent than once every 20 minutes. We refresh at 50 minutes:
   * comfortably inside the expiry, comfortably outside the throttle.
   */
  private static readonly TOKEN_TTL_MS = 50 * 60_000;

  private signingKey?: KeyObject;
  private providerToken?: { value: string; issuedAt: number };
  private session?: ClientHttp2Session;

  constructor(private readonly config: APNsConfig) {}

  /** Sends a single notification. Token rejections should be unregistered. */
  async send(message: APNsMessage): Promise<APNsResult> {
    const jwt = this.signProviderToken();
    const payload = this.buildPayload(message);
    const res = await this.http2Request(message.deviceToken, payload, jwt);
    return this.interpretResponse(res);
  }

  /** Closes the shared HTTP/2 session. Call during graceful shutdown. */
  close(): void {
    this.session?.close();
    this.session = undefined;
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
    const cached = this.providerToken;
    if (cached && Date.now() - cached.issuedAt < APNsClient.TOKEN_TTL_MS) {
      return cached.value;
    }

    const issuedAt = Date.now();
    const header = { alg: 'ES256', kid: this.config.keyId, typ: 'JWT' };
    const claims = { iss: this.config.teamId, iat: Math.floor(issuedAt / 1000) };
    const signingInput =
      `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claims))}`;

    // ES256 signatures must be the raw 64-byte r||s pair (JOSE), not DER.
    const signature = cryptoSign('SHA256', Buffer.from(signingInput), {
      key: this.loadSigningKey(),
      dsaEncoding: 'ieee-p1363',
    });

    const token = `${signingInput}.${base64url(signature)}`;
    this.providerToken = { value: token, issuedAt };
    return token;
  }

  /** Reads and caches the .p8 private key from the secrets mount. */
  private loadSigningKey(): KeyObject {
    if (!this.signingKey) {
      this.signingKey = createPrivateKey(readFileSync(this.config.signingKeyPath));
    }
    return this.signingKey;
  }

  /** POSTs the payload to APNs over a reused, multiplexed HTTP/2 session. */
  private http2Request(
    deviceToken: string,
    payload: Record<string, unknown>,
    jwt: string,
  ): Promise<APNsResponse> {
    const body = JSON.stringify(payload);
    const session = this.getSession();

    return new Promise<APNsResponse>((resolve, reject) => {
      const req = session.request({
        [HTTP2_HEADER_METHOD]: 'POST',
        [HTTP2_HEADER_PATH]: `/3/device/${deviceToken}`,
        [HTTP2_HEADER_SCHEME]: 'https',
        authorization: `bearer ${jwt}`,
        'apns-topic': this.config.bundleId,
        // Required since iOS 13. APNs rejects alert pushes sent without an
        // `apns-push-type` header — omitting it silently drops delivery.
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(body),
      });

      let status = 0;
      let data = '';
      req.setEncoding('utf8');
      req.on('response', (headers) => {
        status = Number(headers[HTTP2_HEADER_STATUS] ?? 0);
      });
      req.on('data', (chunk) => {
        data += chunk;
      });
      req.on('end', () => resolve({ status, body: data }));
      req.on('error', reject);
      req.end(body);
    });
  }

  /** Lazily opens the HTTP/2 session, reconnecting if a prior one dropped. */
  private getSession(): ClientHttp2Session {
    if (!this.session || this.session.closed || this.session.destroyed) {
      const session = connect(`https://${this.host}`);
      // Drop the reference on failure so the next send reconnects cleanly;
      // in-flight request promises reject via their own stream listeners.
      session.once('error', () => {
        if (this.session === session) this.session = undefined;
      });
      session.once('close', () => {
        if (this.session === session) this.session = undefined;
      });
      this.session = session;
    }
    return this.session;
  }

  /** Maps an APNs HTTP response to a result the worker can act on. */
  private interpretResponse(res: APNsResponse): APNsResult {
    if (res.status === 200) {
      return { ok: true };
    }
    return { ok: false, reason: this.parseRejectionReason(res.body) };
  }

  /** Extracts the APNs `reason` field, defaulting unknowns to a retryable fault. */
  private parseRejectionReason(body: string): APNsRejectionReason {
    let reason = '';
    try {
      reason = String((JSON.parse(body) as { reason?: string }).reason ?? '');
    } catch {
      // Non-JSON body (e.g. an edge gateway error) — treat as transient.
    }
    return (KNOWN_REJECTION_REASONS as readonly string[]).includes(reason)
      ? (reason as APNsRejectionReason)
      : 'InternalServerError';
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
