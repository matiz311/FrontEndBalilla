import {store} from './store';
import type {Session} from './types';

/** Current session, in memory only: a cold start, logout or expiry returns to the access screen. */
export const session = store<Session | null>(null);

export function activeToken(now = Date.now()): string | null {
  const s = session.get();
  if (!s) return null;
  if (s.expiresAt <= now) { session.set(null); return null; }
  return s.sessionToken;
}

export function clearSession(): void {
  session.set(null);
}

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
