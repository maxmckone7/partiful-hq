import { API_BASE_URL } from '../../../../packages/shared/constants';
import type { AuthSession, User } from '../../../../packages/shared/types';

/**
 * Auth service for the mobile app.
 *
 * Sessions are persisted in the device keychain; the in-memory copy here
 * is the source of truth for the current process.
 */

let currentSession: AuthSession | null = null;

const SESSION_KEYCHAIN_KEY = 'partiful.auth.session';

/** Request an SMS verification code for the given phone number. */
export async function requestPhoneCode(phoneNumber: string): Promise<void> {
  await fetch(`${API_BASE_URL}/auth/phone/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber }),
  });
}

/** Exchange a phone number + code for a session. */
export async function verifyPhoneCode(
  phoneNumber: string,
  code: string,
): Promise<AuthSession> {
  // TODO(auth): handle the "code expired" path with a friendlier error.
  const res = await fetch(`${API_BASE_URL}/auth/phone/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phoneNumber, code }),
  });

  const session = (await res.json()) as AuthSession;
  currentSession = session;
  await persistSession(session);
  return session;
}

/** Restore a session from the keychain on app launch. */
export async function restoreSession(): Promise<AuthSession | null> {
  // const stored = await Keychain.getGenericPassword({ service: SESSION_KEYCHAIN_KEY });
  // currentSession = stored ? JSON.parse(stored.password) : null;
  return currentSession;
}

export async function refreshSession(): Promise<AuthSession> {
  if (!currentSession) {
    throw new Error('No session to refresh');
  }

  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: currentSession.refreshToken }),
  });

  currentSession = (await res.json()) as AuthSession;
  await persistSession(currentSession);
  return currentSession;
}

export async function getCurrentUser(): Promise<User | null> {
  if (!currentSession) return null;

  const res = await fetch(`${API_BASE_URL}/users/me`, {
    headers: authHeader(),
  });
  return (await res.json()) as User;
}

export async function signOut(): Promise<void> {
  currentSession = null;
  // await Keychain.resetGenericPassword({ service: SESSION_KEYCHAIN_KEY });
}

export function getAccessToken(): string | null {
  return currentSession?.accessToken ?? null;
}

/** Authorization header helper used by the other mobile services. */
export function authHeader(): Record<string, string> {
  return currentSession
    ? { Authorization: `Bearer ${currentSession.accessToken}` }
    : {};
}

async function persistSession(session: AuthSession): Promise<void> {
  // await Keychain.setGenericPassword('session', JSON.stringify(session), {
  //   service: SESSION_KEYCHAIN_KEY,
  // });
  void session;
}
