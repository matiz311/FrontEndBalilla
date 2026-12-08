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

export function clearSession(reason: 'expired' | 'logout' = 'logout'): void {
  if (!session.get()) return;
  sessionEnd.set(reason);
  session.set(null);
}

session.subscribe(s => { if (s) sessionEnd.set(null); });

let cachedPlayer: {token: string; playerId: Promise<string>} | null = null;

/** playerId of the session (GET /v1/me), fetched once per session. */
export function playerId(token: string, me: (t: string) => Promise<{playerId: string}>): Promise<string> {
  if (cachedPlayer?.token !== token) {
    const p = me(token).then(r => r.playerId);
    cachedPlayer = {token, playerId: p};
    p.catch(() => { if (cachedPlayer?.playerId === p) cachedPlayer = null; });
  }
  return cachedPlayer.playerId;
}

session.subscribe(s => { if (!s) cachedPlayer = null; });
