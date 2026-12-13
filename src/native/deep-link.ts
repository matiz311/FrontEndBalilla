import {parseToken, type TokenKind} from '../lib/fragment';
import type {Route} from '../lib/router';

/** Hosts of the balilla:// links handed over by the project website (site/open-app.js): balilla://invito?t=<token>. */
const HOSTS: Record<string, {kind: TokenKind; route: Route['name']}> = {
  invito: {kind: 'pairing', route: 'invite'},
  dispositivo: {kind: 'transfer', route: 'device'},
  condiviso: {kind: 'share', route: 'shared'},
};

export interface DeepLink {kind: TokenKind; route: 'invite' | 'device' | 'shared'; token: string}

/** Parses a link that opened the app. Only balilla:// links with a well-formed token of the expected kind count. */
export function parseDeepLink(url: string): DeepLink | null {
  const m = /^balilla:\/\/([a-z]+)\/?\?(.*)$/i.exec(url.trim());
  if (!m) return null;
  const target = HOSTS[(m[1] ?? '').toLowerCase()];
  if (!target) return null;
  const token = parseToken(new URLSearchParams(m[2] ?? '').get('t') ?? '', target.kind);
  return token ? {kind: target.kind, route: target.route as DeepLink['route'], token} : null;
}
