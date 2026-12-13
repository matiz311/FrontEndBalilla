import {App} from '@capacitor/app';
import {registerPlugin, type PluginListenerHandle} from '@capacitor/core';
import {SecureStoragePlugin} from 'capacitor-secure-storage-plugin';
import {critical, isCritical} from '../lib/critical';
import {installed} from '../lib/release';
import {compareSemver, isSemver} from '../lib/semver';
import {session} from '../lib/session';
import type {Session} from '../lib/types';
import {patchUpdates, setUpdateEngine, updates} from '../lib/updates';
import {validUpdate, type AppUpdateInfo} from './update-info';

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

/** Persistent session in the Android Keystore-backed storage: the user stays signed in; passkeys still sign. */
async function persistSession(): Promise<void> {
  try {
    const {value} = await SecureStoragePlugin.get({key: SESSION_KEY});
    const s: unknown = JSON.parse(value);
    if (validSession(s) && s.expiresAt > Date.now()) session.set(s);
    else await SecureStoragePlugin.remove({key: SESSION_KEY});
  } catch { /* nothing stored yet */ }
  session.subscribe(s => {
    const op = s ? SecureStoragePlugin.set({key: SESSION_KEY, value: JSON.stringify(s)}) : SecureStoragePlugin.remove({key: SESSION_KEY});
    op.catch(() => undefined);
  });
}

function startAppUpdates(): void {
  let target: AppUpdateInfo | null = null;
  let failedBuild: string | null = null;
  let current = 0;

  const apply = async (): Promise<void> => {
    if (!target) return;
    if (isCritical()) { patchUpdates({deferred: true}); return; }
    const {canInstall} = await Updater.info();
    if (!canInstall) { patchUpdates({status: 'permission', deferred: false}); return; }
    patchUpdates({status: 'installing', deferred: false, failure: null});
    try {
      const r = await Updater.install({url: target.apk.url, sha256: target.apk.sha256, size: target.apk.size});
      if (r.status === 'failed') throw new Error(r.message);
      // 'installing': Android replaces the app and restarts it. 'user_action': Android asked for a confirmation.
    } catch {
      failedBuild = target.buildId;
      patchUpdates({status: 'error', failure: 'Aggiornamento non riuscito. Riprova con «Controlla aggiornamenti».'});
    }
  };

  const check = async ({manual = false, force = false}: {manual?: boolean; force?: boolean}): Promise<void> => {
    const s = updates.get();
    if (s.status === 'checking' || s.status === 'installing') return;
    if (!manual && !force && s.lastCheck && Date.now() - s.lastCheck < AUTO_INTERVAL_MS) return;
    patchUpdates({status: 'checking', failure: null});
    let info: unknown;
    try {
      const res = await fetch(import.meta.env.VITE_UPDATE_URL!, {cache: 'no-store', credentials: 'omit'});
      if (!res.ok) throw new Error(String(res.status));
      info = JSON.parse(await res.text());
    } catch {
      patchUpdates({status: navigator.onLine ? 'error' : 'offline', lastCheck: Date.now()});
      return;
    }
    if (!validUpdate(info)) { patchUpdates({status: 'error', lastCheck: Date.now()}); return; }
    if (info.versionCode <= current) {
      target = null;
      patchUpdates({status: 'current', available: info, kind: null, mandatory: false, lastCheck: Date.now()});
      return;
    }
    const mandatory = (isSemver(info.minimumVersion) && compareSemver(installed.version, info.minimumVersion) < 0) || info.api !== installed.api;
    target = info;
    patchUpdates({status: 'ready', available: info, kind: 'update', mandatory, lastCheck: Date.now(), dismissed: false});
    // Transparent update: installs on its own, outside critical operations, unless it already failed for this build.
    if (manual || failedBuild !== info.buildId) await apply();
  };

  setUpdateEngine({
    check, apply,
    async grantPermission() { await Updater.openInstallSettings(); },
  });

  void (async () => {
    try { current = (await Updater.info()).versionCode; } catch { patchUpdates({status: 'unsupported'}); return; }
    try {
      const previous = localStorage.getItem(VERSION_KEY);
      if (previous && previous !== installed.version) patchUpdates({justUpdated: installed.version});
      localStorage.setItem(VERSION_KEY, installed.version);
    } catch { /* storage unavailable */ }
    void Updater.addListener('status', e => {
      if (e.status === 'failed') {
        failedBuild = target?.buildId ?? null;
        patchUpdates({status: 'error', failure: 'Aggiornamento non riuscito. Riprova con «Controlla aggiornamenti».'});
      }
    });
    critical.subscribe(labels => { if (!labels.length && updates.get().deferred) void apply(); });
    void App.addListener('resume', () => {
      // Back from the system setting: retry if the permission is now granted, otherwise check as usual.
      if (updates.get().status === 'permission') void apply(); else void check({});
    });
    addEventListener('online', () => void check({force: true}));
    setInterval(() => void check({}), AUTO_INTERVAL_MS);
    await check({force: true});
  })();
}

export async function initNative(): Promise<void> {
  await persistSession();
  startAppUpdates();
}
