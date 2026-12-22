import {store} from './store';
import type {Session} from './types';

/** Current session, in memory only: a cold start, logout or expiry returns to the access screen. */
export const session = store<Session | null>(null);

/** Why the last session ended, to explain the access screen ("expired" after a 401 or the expiry time). */
export const sessionEnd = store<'expired' | 'logout' | null>(null);

export function activeToken(now = Date.now()): string | null {
  const s = session.get();
  if (!s) return null;
  if (s.expiresAt <= now) { clearSession('expired'); return null; }
  return s.sessionToken;
}

/** Android only: what must be undone on the service while the session is still valid. Never blocks the logout. */
export const beforeLogout: {fn: ((token: string) => Promise<unknown>) | null} = {fn: null};

export function clearSession(reason: 'expired' | 'logout' = 'logout'): void {
  if (!session.get()) return;
  sessionEnd.set(reason);
  session.set(null);
}

session.subscribe(s => { if (s) sessionEnd.set(null); });
