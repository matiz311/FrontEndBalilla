import {publicOrigin} from './platform';
// Tokens for invites, device transfer and shares travel in the URL fragment, which browsers do not send to servers.
// The fragment is read once and removed from the address bar; the token then lives in memory only.
const TOKEN = /^(pairing|transfer|share)\.[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;

export type TokenKind = 'pairing' | 'transfer' | 'share';

/** Validates a token pasted or scanned by the user. Accepts a bare token or a full link carrying it in the fragment. */
export function parseToken(text: string, kind: TokenKind): string | null {
  const raw = text.trim();
  let candidate = raw;
  const hash = raw.indexOf('#');
  if (hash >= 0) candidate = raw.slice(hash + 1);
  candidate = decodeURIComponent(candidate).trim();
  const m = TOKEN.exec(candidate);
  return m && m[1] === kind ? candidate : null;
}

/** Reads the token from location.hash and strips the fragment without adding a history entry. */
export function takeFragmentToken(kind: TokenKind, loc: Location = location, hist: History = history): string | null {
  if (!loc.hash) return null;
  const token = parseToken(loc.hash, kind);
  hist.replaceState(hist.state, '', loc.pathname + loc.search);
  return token;
}

export const linkPaths = {pairing: '/invito', transfer: '/dispositivo', share: '/condiviso'} as const;

/** Link carried by a QR or shared by the app. In the Android app the origin is the project website
 * (…/invito/#token), which opens the app or explains how to install it; the token stays in the fragment. */
export function tokenLink(kind: TokenKind, token: string, origin: string = publicOrigin()): string {
  return `${origin}${linkPaths[kind]}/#${token}`;
}
