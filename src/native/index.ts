import {App} from '@capacitor/app';
import {registerPlugin} from '@capacitor/core';
import {SecureStoragePlugin} from 'capacitor-secure-storage-plugin';
import {login, remember} from './identity';
import {session} from '../lib/session';
import type {Session} from '../lib/types';
import {startAppUpdates, type UpdaterPlugin} from './updater';
import {isFriendsLink, isPlayLink, parseDeepLink, parseMatchLink} from './deep-link';
import {startNotifications} from './notify';
import {navigate, tokens, visit} from '../lib/router';

// Android app only (VITE_NATIVE=1). Loaded before the first render by main.tsx.

const Updater = registerPlugin<UpdaterPlugin>('BalillaUpdater');

const SESSION_KEY = 'balilla.session';
const VERSION_KEY = 'balilla.app.version';

const validSession = (s: unknown): s is Session => {
  const x = s as Session;
  return !!x && typeof x.accountId === 'string' && typeof x.sessionToken === 'string' && Number.isSafeInteger(x.expiresAt);
};

/** Whitelist fields, including when restoring sessions written by older builds. */
export function sessionFields({accountId, sessionToken, expiresAt, device}: Session): Session {
  return {accountId, sessionToken, expiresAt, ...(device && {device})};
}

async function persistSession(): Promise<void> {
  let writes = Promise.resolve();
  session.subscribe(s => {
    writes = writes.then(async () => {
      if (!s) { await SecureStoragePlugin.remove({key: SESSION_KEY}); return; }
      if (s.device) await remember(s.device).catch(() => undefined);
      await SecureStoragePlugin.set({key: SESSION_KEY, value: JSON.stringify(sessionFields(s))});
    }).catch(() => undefined);
  });
  try {
    const {value} = await SecureStoragePlugin.get({key: SESSION_KEY});
    const s: unknown = JSON.parse(value);
    if (validSession(s) && s.expiresAt > Date.now()) session.set(sessionFields(s));
    else if (validSession(s) && s.device) session.set(await login(s.device));
    else await SecureStoragePlugin.remove({key: SESSION_KEY});
  } catch { /* Missing, offline or revoked. Offer manual access, never loop. */ }
}

/** Links handed over by the project website (balilla://invito?t=…): the token goes where a fragment link would put it. */
function openDeepLinks(): void {
  const open = (url: string | undefined) => {
    // A notification of a friends' match to confirm (ADR 0028 of BackendBalilla) opens that match.
    const matchId = url ? parseMatchLink(url) : null;
    if (matchId) { navigate({name: 'match', matchId}); return; }
    if (url && isFriendsLink(url)) { navigate({name: 'friends'}); return; }
    if (url && isPlayLink(url)) { navigate({name: 'play'}); return; }
    const link = url ? parseDeepLink(url) : null;
    if (!link) return;
    tokens[link.kind].set(link.token);
    visit.set(visit.get() + 1);
    navigate({name: link.route});
  };
  void App.addListener('appUrlOpen', e => open(e.url));
  App.getLaunchUrl().then(l => open(l?.url)).catch(() => undefined);
}

export async function initNative(): Promise<void> {
  await persistSession();
  const resumed = startAppUpdates(Updater, VERSION_KEY);
  void App.addListener('resume', resumed);
  openDeepLinks();
  startNotifications();
}
