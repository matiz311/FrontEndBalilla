import {critical, isCritical} from '../lib/critical';
import {installed} from '../lib/release';
import {compareSemver, isSemver} from '../lib/semver';
import {route, type Route} from '../lib/router';
import {patchUpdates, setUpdateEngine, updates} from '../lib/updates';
import {validUpdate, type AppUpdateInfo} from './update-info';

// Update cycle of the Android app (ADR 0024). The APK is downloaded in silence and the notice says it is ready.
// Android's installer, and Play Protect with it, opens only when the player taps «Aggiorna ora» or when the app is open
// and at rest: never on its own during a match, a form or any other activity.

export interface UpdaterPlugin {
  info(): Promise<{versionCode: number; versionName: string; canInstall: boolean; sdk: number}>;
  download(o: {url: string; sha256: string; size: number}): Promise<{status: 'ready' | 'failed'; message?: string}>;
  install(o: {sha256: string; size: number}): Promise<{status: 'installing' | 'user_action' | 'failed'; message?: string}>;
  openInstallSettings(): Promise<void>;
  addListener(event: 'status', cb: (e: {status: string; message?: string}) => void): Promise<unknown>;
}

const AUTO_INTERVAL_MS = 10 * 60_000;
const CHECK_TIMEOUT_MS = 15_000;         // update.json
const DOWNLOAD_TIMEOUT_MS = 4 * 60_000;
const INSTALL_TIMEOUT_MS = 4 * 60_000;   // the app is replaced (and killed) well before
const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000];
export const QUIET_MS = 60_000;          // without touches before an update installs on its own
export const TICK_MS = 5_000;

/** Screens where nothing is under way: only here an update may install on its own. */
const RESTING: ReadonlySet<Route['name']> = new Set<Route['name']>(['home', 'play', 'friends', 'teams', 'history', 'leaderboard', 'shop', 'profile', 'info', 'privacy', 'terms']);

/** A match on screen is an activity even after my signature: this phone may still carry the others' score. */
const atTheTable = () => ['match', 'friendly', 'invite'].includes(route.get().name);

export interface Moment {critical: boolean; screen: Route['name']; hidden: boolean; editing: boolean; quietMs: number}
/** May an update nobody asked for install now? */
export const atRest = (m: Moment): boolean => !m.critical && !m.hidden && !m.editing && RESTING.has(m.screen) && m.quietMs >= QUIET_MS;

/** A dialog, the camera, a focused field or one with text in it: something would be lost or interrupted. */
function editing(): boolean {
  if (document.querySelector('[role="dialog"], [role="alertdialog"], dialog[open], .scanner')) return true;
  if (document.activeElement?.matches('input, textarea, select')) return true;
  return [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')]
    .some(f => !['checkbox', 'radio', 'range', 'color', 'hidden', 'button', 'submit'].includes(f.type) && f.value !== '');
}

/** Rejects after `ms`: the native HTTP bridge and the plugin do not honour AbortSignal. */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  return Promise.race([p, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), ms); })])
    .finally(() => clearTimeout(timer));
}

/** Starts the cycle. Returns the handler of the app's return to the foreground. */
export function startAppUpdates(Updater: UpdaterPlugin, versionKey: string): () => void {
  let target: AppUpdateInfo | null = null;
  let downloaded = '';               // SHA-256 of the APK already on the phone
  let current = 0;
  let busy = false;                  // a check or a download is running
  let installing = false;
  let tried = '';                    // build whose installation already started once: never again without a tap
  let failures = 0;
  let retryAt = 0;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let watchdog: ReturnType<typeof setTimeout> | undefined;
  let lastTouch = Date.now();

  /** Network trouble while downloading: silent, tried again with growing delays (1, 5, 15, 30 minutes). */
  const downloadFailed = (message: string) => {
    const delay = RETRY_DELAYS_MS[Math.min(failures++, RETRY_DELAYS_MS.length - 1)]!;
    retryAt = Date.now() + delay;
    patchUpdates({status: 'error', failure: message});
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => void check({force: true}), delay);
  };

  /** Refused, cancelled or blocked by Android: the APK stays on the phone and only a tap tries again. */
  const installFailed = () => {
    if (!installing) return;
    installing = false;
    clearTimeout(watchdog);
    patchUpdates({status: 'error', failure: 'Aggiornamento non installato. Tocca «Riprova» quando vuoi.'});
  };

  const download = async (): Promise<boolean> => {
    if (!target) return false;
    if (downloaded === target.apk.sha256) return true;
    const {url, sha256, size} = target.apk;
    patchUpdates({status: 'downloading', failure: null});
    try {
      const r = await withTimeout(Updater.download({url, sha256, size}), DOWNLOAD_TIMEOUT_MS);
      if (r.status !== 'ready') throw new Error(r.message);
      downloaded = sha256; failures = 0; retryAt = 0;
      return true;
    } catch {
      downloadFailed('Download non riuscito. Riprovo tra poco.');
      return false;
    }
  };

  const install = async (): Promise<void> => {
    if (!target || installing) return;
    if (isCritical()) { patchUpdates({deferred: true}); return; }
    let canInstall = false;
    try { canInstall = (await withTimeout(Updater.info(), CHECK_TIMEOUT_MS)).canInstall; } catch { /* asked again below */ }
    if (!canInstall) { patchUpdates({status: 'permission', deferred: false}); return; }
    // Something may have started in the meantime, for example a match.
    if (isCritical()) { patchUpdates({deferred: true}); return; }
    installing = true;
    tried = target.buildId;
    patchUpdates({status: 'installing', deferred: false, failure: null});
    watchdog = setTimeout(installFailed, INSTALL_TIMEOUT_MS);
    try {
      const r = await Updater.install({sha256: target.apk.sha256, size: target.apk.size});
      // 'installing': Android replaces the app and restarts it, after its own checks. The 'status' event reports a refusal.
      if (r.status === 'failed') throw new Error(r.message);
    } catch {
      downloaded = '';   // the file may be gone from the cache: «Riprova» downloads it again
      installFailed();
    }
  };

  const check = async ({manual = false, force = false}: {manual?: boolean; force?: boolean}): Promise<void> => {
    const s = updates.get();
    if (busy || installing) return;
    if (!manual && (document.hidden || isCritical())) return;
    if (!manual && !force && s.lastCheck && Date.now() - s.lastCheck < AUTO_INTERVAL_MS) return;
    if (!manual && retryAt && Date.now() < retryAt) return;
    busy = true;
    try {
      // An update already announced stays on screen while a newer one is looked for.
      const announced = !!target && downloaded === target.apk.sha256;
      if (!announced || manual) patchUpdates({status: 'checking', failure: null});
      let info: unknown;
      try {
        const res = await withTimeout(fetch(import.meta.env.VITE_UPDATE_URL!, {cache: 'no-store', credentials: 'omit'}), CHECK_TIMEOUT_MS);
        if (!res.ok) throw new Error(String(res.status));
        info = JSON.parse(await withTimeout(res.text(), CHECK_TIMEOUT_MS));
      } catch {
        if (announced) { patchUpdates({status: manual ? 'ready' : s.status, lastCheck: Date.now()}); return; }
        patchUpdates({status: navigator.onLine ? 'error' : 'offline', lastCheck: Date.now(),
          failure: navigator.onLine ? 'Controllo degli aggiornamenti non riuscito: connessione lenta o assente.' : null});
        return;
      }
      if (!validUpdate(info)) { patchUpdates({status: announced ? 'ready' : 'error', lastCheck: Date.now()}); return; }
      if (info.versionCode <= current) {
        target = null; failures = 0; retryAt = 0;
        patchUpdates({status: 'current', available: info, kind: null, mandatory: false, deferred: false, lastCheck: Date.now()});
        return;
      }
      const mandatory = (isSemver(info.minimumVersion) && compareSemver(installed.version, info.minimumVersion) < 0) || info.api !== installed.api;
      const same = target?.buildId === info.buildId;
      target = info;
      patchUpdates({available: info, kind: 'update', mandatory, lastCheck: Date.now(), dismissed: same && !manual && s.dismissed});
      if (same && announced && !manual) return;   // keeps «Consenti» or «Riprova» as they are
      if (await download()) {
        lastTouch = Date.now();   // the notice stays up for a quiet minute before anything happens
        patchUpdates({status: 'ready', failure: null});
      }
    } finally { busy = false; }
    if (updates.get().deferred) tick();
  };

  /** «Aggiorna ora», «Riprova». */
  const apply = async (): Promise<void> => {
    if (busy) { patchUpdates({deferred: true}); return; }
    retryAt = 0;
    if (!target) { await check({manual: true}); return; }
    if (downloaded !== target.apk.sha256) {
      busy = true;
      try { if (!await download()) return; patchUpdates({status: 'ready'}); } finally { busy = false; }
    }
    await install();
  };

  const tick = () => {
    if (!target || busy || installing || document.hidden || downloaded !== target.apk.sha256) return;
    const s = updates.get();
    if (s.deferred) { if (!isCritical() && !atTheTable()) void install(); return; }
    if (s.status !== 'ready' || s.dismissed || tried === target.buildId) return;
    if (atRest({critical: isCritical(), screen: route.get().name, hidden: document.hidden, editing: editing(), quietMs: Date.now() - lastTouch})) void install();
  };

  setUpdateEngine({check, apply, async grantPermission() { await Updater.openInstallSettings(); }});
  for (const e of ['pointerdown', 'keydown', 'scroll', 'visibilitychange']) document.addEventListener(e, () => { lastTouch = Date.now(); }, {capture: true, passive: true});
  route.subscribe(() => { lastTouch = Date.now(); });
  critical.subscribe(() => { lastTouch = Date.now(); });

  void (async () => {
    try { current = (await withTimeout(Updater.info(), CHECK_TIMEOUT_MS)).versionCode; } catch { patchUpdates({status: 'unsupported'}); return; }
    try {
      const previous = localStorage.getItem(versionKey);
      if (previous && previous !== installed.version) patchUpdates({justUpdated: installed.version});
      localStorage.setItem(versionKey, installed.version);
    } catch { /* storage unavailable */ }
    void Updater.addListener('status', e => { if (e.status === 'failed') installFailed(); });
    addEventListener('online', () => void check({}));
    setInterval(() => void check({}), AUTO_INTERVAL_MS);
    setInterval(tick, TICK_MS);
    await check({force: true});
  })();

  return () => {
    // Back from the system setting: goes on if the permission is now granted, otherwise checks as usual.
    if (updates.get().status === 'permission') void install(); else void check({});
  };
}
