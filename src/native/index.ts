import {App} from '@capacitor/app';
import {registerPlugin, type PluginListenerHandle} from '@capacitor/core';
import {SecureStoragePlugin} from 'capacitor-secure-storage-plugin';
import {critical, isCritical} from '../lib/critical';
import {installed} from '../lib/release';
import {compareSemver, isSemver} from '../lib/semver';
import {login, remember} from './identity';
import {session} from '../lib/session';
import type {Session} from '../lib/types';
import {patchUpdates, setUpdateEngine, updates} from '../lib/updates';
import {validUpdate, type AppUpdateInfo} from './update-info';
import {isFriendsLink, parseDeepLink, parseMatchLink} from './deep-link';
import {startNotifications} from './notify';
import {navigate, tokens, visit} from '../lib/router';

// Android app only (VITE_NATIVE=1). Loaded before the first render by main.tsx.

interface UpdaterPlugin {
  info(): Promise<{versionCode: number; versionName: string; canInstall: boolean; sdk: number}>;
  install(o: {url: string; sha256: string; size: number}): Promise<{status: 'installing' | 'user_action' | 'failed'; message?: string}>;
  openInstallSettings(): Promise<void>;
  addListener(event: 'status', cb: (e: {status: string; message?: string}) => void): Promise<PluginListenerHandle>;
}
const Updater = registerPlugin<UpdaterPlugin>('BalillaUpdater');

const SESSION_KEY = 'balilla.session';
const VERSION_KEY = 'balilla.app.version';
const AUTO_INTERVAL_MS = 10 * 60 * 1000;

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

const CHECK_TIMEOUT_MS = 15_000;        // update.json
const INSTALL_TIMEOUT_MS = 4 * 60_000;  // download + install: the app is replaced (and killed) well before
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000];

/** Rejects after `ms`: the native HTTP bridge and the plugin do not honour AbortSignal. */
const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
  Promise.race([p, new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms))]);

function startAppUpdates(): void {
  let target: AppUpdateInfo | null = null;
  let current = 0;
  let installStartedAt = 0;
  let failures = 0;
  let retryAt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  // Network errors and timeouts never leave the update stuck: the state goes back to an error with «Riprova» and an
  // automatic retry with growing delays (1, 5, 15, 30 minutes); a manual check retries at once.
  const fail = (message: string) => {
    failures++;
    const delay = RETRY_DELAYS_MS[Math.min(failures - 1, RETRY_DELAYS_MS.length - 1)]!;
    retryAt = Date.now() + delay;
    installStartedAt = 0;
    patchUpdates({status: 'error', failure: message});
    if (retryTimer) clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void check({force: true}), delay);
  };

  const apply = async (): Promise<void> => {
    if (!target) return;
    if (isCritical()) { patchUpdates({deferred: true}); return; }
    let canInstall = false;
    try { canInstall = (await withTimeout(Updater.info(), CHECK_TIMEOUT_MS)).canInstall; } catch { /* checked again below */ }
    if (!canInstall) { patchUpdates({status: 'permission', deferred: false}); return; }
    installStartedAt = Date.now();
    patchUpdates({status: 'installing', deferred: false, failure: null});
    try {
      const r = await withTimeout(Updater.install({url: target.apk.url, sha256: target.apk.sha256, size: target.apk.size}), INSTALL_TIMEOUT_MS);
      if (r.status === 'failed') throw new Error(r.message);
      // 'installing': Android replaces the app and restarts it. 'user_action': Android asked for a confirmation.
      // If nothing happens within the timeout, the watchdog below reports it.
      setTimeout(() => {
        if (installStartedAt && Date.now() - installStartedAt >= INSTALL_TIMEOUT_MS) fail('Aggiornamento non completato. Riprova.');
      }, INSTALL_TIMEOUT_MS);
    } catch (e) {
      fail(e instanceof Error && e.message === 'timeout'
        ? 'Download troppo lento o connessione assente. Riprovo da solo tra poco, oppure tocca «Riprova».'
        : 'Aggiornamento non riuscito. Riprovo da solo tra poco, oppure tocca «Riprova».');
    }
  };

  const check = async ({manual = false, force = false}: {manual?: boolean; force?: boolean}): Promise<void> => {
    const s = updates.get();
    if (!manual && (document.hidden || isCritical())) return;
    if (s.status === 'checking') return;
    if (s.status === 'installing' && installStartedAt && Date.now() - installStartedAt < INSTALL_TIMEOUT_MS) return;
    if (!manual && !force && s.lastCheck && Date.now() - s.lastCheck < AUTO_INTERVAL_MS) return;
    if (!manual && retryAt && Date.now() < retryAt) return;
    patchUpdates({status: 'checking', failure: null});
    let info: unknown;
    try {
      const res = await withTimeout(fetch(import.meta.env.VITE_UPDATE_URL!, {cache: 'no-store', credentials: 'omit'}), CHECK_TIMEOUT_MS);
      if (!res.ok) throw new Error(String(res.status));
      info = JSON.parse(await withTimeout(res.text(), CHECK_TIMEOUT_MS));
    } catch {
      patchUpdates({status: navigator.onLine ? 'error' : 'offline', lastCheck: Date.now(),
        failure: navigator.onLine ? 'Controllo degli aggiornamenti non riuscito: connessione lenta o assente.' : null});
      return;
    }
    if (!validUpdate(info)) { patchUpdates({status: 'error', lastCheck: Date.now()}); return; }
    if (info.versionCode <= current) {
      target = null; failures = 0; retryAt = 0;
      patchUpdates({status: 'current', available: info, kind: null, mandatory: false, lastCheck: Date.now()});
      return;
    }
    const mandatory = (isSemver(info.minimumVersion) && compareSemver(installed.version, info.minimumVersion) < 0) || info.api !== installed.api;
    target = info;
    patchUpdates({status: 'ready', available: info, kind: 'update', mandatory, lastCheck: Date.now(), dismissed: false});
    // Transparent update: installs on its own, outside critical operations.
    await apply();
  };

  setUpdateEngine({
    check,
    apply: async () => { retryAt = 0; await apply(); },
    async grantPermission() { await Updater.openInstallSettings(); },
  });

  void (async () => {
    try { current = (await withTimeout(Updater.info(), CHECK_TIMEOUT_MS)).versionCode; } catch { patchUpdates({status: 'unsupported'}); return; }
    try {
      const previous = localStorage.getItem(VERSION_KEY);
      if (previous && previous !== installed.version) patchUpdates({justUpdated: installed.version});
      localStorage.setItem(VERSION_KEY, installed.version);
    } catch { /* storage unavailable */ }
    void Updater.addListener('status', e => {
      if (e.status === 'failed') fail('Installazione non riuscita. Riprovo da solo tra poco, oppure tocca «Riprova».');
    });
    critical.subscribe(labels => { if (!labels.length && updates.get().deferred) void apply(); });
    void App.addListener('resume', () => {
      // Back from the system setting: retry if the permission is now granted, otherwise check as usual.
      if (updates.get().status === 'permission') void apply(); else void check({});
    });
    addEventListener('online', () => void check({}));
    setInterval(() => void check({}), AUTO_INTERVAL_MS);
    await check({force: true});
  })();
}

/** Links handed over by the project website (balilla://invito?t=…): the token goes where a fragment link would put it. */
function openDeepLinks(): void {
  const open = (url: string | undefined) => {
    // A notification of a friends' match to confirm (ADR 0028 of BackendBalilla) opens that match.
    const matchId = url ? parseMatchLink(url) : null;
    if (matchId) { navigate({name: 'match', matchId}); return; }
    if (url && isFriendsLink(url)) { navigate({name: 'friends'}); return; }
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
  startAppUpdates();
  openDeepLinks();
  startNotifications();
}
