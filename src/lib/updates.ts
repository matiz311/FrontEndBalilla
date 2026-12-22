import {critical, isCritical} from './critical';
import {installed, type ReleaseInfo} from './release';
import {compareSemver, isSemver} from './semver';
import {store} from './store';

// In-app update cycle (FrontEndBalilla issue #3):
// /version.json (never cached) says which build is deployed; registration.update() downloads its service worker, which
// precaches the new build and waits. The banner appears only when that worker is installed and is the announced build.
// "Aggiorna ora" activates it when no critical operation runs, then the page reloads once on controllerchange.

export type UpdateStatus =
  | 'unsupported'   // no service worker (development or old browser): version shown, no update cycle
  | 'idle' | 'checking'
  | 'current'       // the deployed build is the installed one
  | 'downloading'   // a different build is deployed, its worker is installing
  | 'ready'         // the new build is installed and waiting for activation
  | 'offline' | 'error'
  | 'installing'    // Android app: the new APK is downloading or installing, the app will restart
  | 'permission';   // Android app: the user must allow Balilla to install apps once

export interface UpdateState {
  status: UpdateStatus;
  available: ReleaseInfo | null;
  kind: 'update' | 'rollback' | null;
  mandatory: boolean;
  lastCheck: number | null;
  dismissed: boolean;           // "Più tardi" for this build, in memory until the next start
  deferred: boolean;            // the user accepted, waiting for critical operations to end
  appliedElsewhere: boolean;    // another tab activated the new build; this one reloads when safe
  justUpdated: string | null;   // version reached by the last reload, shown once
  failure: string | null;
}

export const updates = store<UpdateState>({
  status: 'idle', available: null, kind: null, mandatory: false, lastCheck: null, dismissed: false, deferred: false,
  appliedElsewhere: false, justUpdated: null, failure: null,
});

/** A newer version waits for the player: shown by the banner, by the Profile tab and by the version panel. */
export const pending = (s: UpdateState): boolean => !!s.available && !!s.kind && ['ready', 'permission', 'error'].includes(s.status);

const patch = (p: Partial<UpdateState>) => updates.set({...updates.get(), ...p});
export const patchUpdates = patch;

/** Alternative update mechanism (the Android app updates its APK instead of a service worker). */
export interface UpdateEngine {
  check(opts: {manual?: boolean; force?: boolean}): Promise<void>;
  apply(): Promise<void>;
  /** Opens the system setting that lets the app install its updates. */
  grantPermission?(): Promise<void>;
}
let engine: UpdateEngine | null = null;
export function setUpdateEngine(e: UpdateEngine): void { engine = e; }
export async function grantPermission(): Promise<void> { await engine?.grantPermission?.(); }

/** Pure decision for a deployed build compared to the installed one. */
export function decide(current: {version: string; buildId: string; api: string}, info: ReleaseInfo) {
  if (info.buildId === current.buildId) return {kind: null, mandatory: false} as const;
  const kind = isSemver(info.version) && compareSemver(info.version, current.version) < 0 ? 'rollback' as const : 'update' as const;
  // Mandatory only when the installed build is explicitly below the minimum or speaks another API version.
  const mandatory = (isSemver(info.minimumVersion) && compareSemver(current.version, info.minimumVersion) < 0) || info.api !== current.api;
  return {kind, mandatory};
}

export function validRelease(x: unknown): x is ReleaseInfo {
  const r = x as ReleaseInfo;
  return !!r && typeof r === 'object' && typeof r.buildId === 'string' && /^[0-9A-Za-z.+_-]{1,80}$/.test(r.buildId) &&
    isSemver(r.version) && typeof r.api === 'string' && Array.isArray(r.changelog);
}

const AUTO_INTERVAL_MS = 10 * 60 * 1000;
const TARGET_KEY = 'balilla.update.target'; // build id only: not sensitive, survives the reload in this tab
let registration: ServiceWorkerRegistration | null = null;
let reloading = false;
let wantApply = false;

function waitingMeta(worker: ServiceWorker): Promise<{buildId: string; version: string} | null> {
  return new Promise(resolve => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 3000);
    channel.port1.onmessage = e => { clearTimeout(timer); resolve(e.data); };
    worker.postMessage({type: 'GET_META'}, [channel.port2]);
  });
}

async function evaluateWaiting(): Promise<void> {
  const waiting = registration?.waiting;
  if (!waiting || !navigator.serviceWorker.controller) return;
  const meta = await waitingMeta(waiting);
  if (!meta || meta.buildId === installed.buildId) return;
  const s = updates.get();
  // A worker of a build other than the announced one (deployment changed meanwhile): check again.
  if (s.available && s.available.buildId !== meta.buildId) { void check({manual: false, force: true}); return; }
  patch({status: 'ready'});
  if (wantApply) void apply();
}

function reloadOnce(): void {
  if (reloading) return;
  reloading = true;
  location.reload();
}

/** Fetches /version.json and starts the download of a different build. Never reports "current" without an answer. */
export async function check({manual = false, force = false} = {}): Promise<void> {
  if (engine) return engine.check({manual, force});
  const s = updates.get();
  if (s.status === 'unsupported' && !manual) return;
  if (!manual && !force && s.lastCheck && Date.now() - s.lastCheck < AUTO_INTERVAL_MS) return;
  if (s.status === 'checking') return;
  if (!navigator.onLine) { patch({status: 'offline', failure: null}); return; }
  patch({status: s.status === 'ready' ? 'ready' : 'checking', failure: null});
  let info: unknown;
  try {
    const res = await fetch('/version.json', {cache: 'no-store', credentials: 'omit'});
    if (!res.ok) throw new Error(String(res.status));
    info = await res.json();
  } catch {
    patch({status: navigator.onLine ? 'error' : 'offline', lastCheck: Date.now()});
    return;
  }
  if (!validRelease(info)) { patch({status: 'error', lastCheck: Date.now()}); return; }
  const {kind, mandatory} = decide(installed, info);
  if (!kind) {
    patch({status: registration ? 'current' : updates.get().status === 'unsupported' ? 'unsupported' : 'current',
      available: info, kind: null, mandatory: false, lastCheck: Date.now()});
    return;
  }
  const sameBuild = updates.get().available?.buildId === info.buildId;
  patch({available: info, kind, mandatory, lastCheck: Date.now(), dismissed: sameBuild ? updates.get().dismissed : false,
    status: sameBuild && updates.get().status === 'ready' ? 'ready' : registration ? 'downloading' : 'unsupported'});
  if (!registration) return;
  try { await registration.update(); } catch { patch({status: 'error'}); return; }
  await evaluateWaiting();
}

/** "Aggiorna ora": activates the waiting build now, or as soon as no critical operation is running. */
export async function apply(): Promise<void> {
  if (engine) return engine.apply();
  wantApply = true;
  const s = updates.get();
  if (!registration) {
    // Without a service worker a reload loads the deployed build directly.
    if (!s.available || !s.kind) return;
    if (isCritical()) { patch({deferred: true}); return; }
    try { sessionStorage.setItem(TARGET_KEY, s.available.buildId); } catch { /* best effort */ }
    reloadOnce();
    return;
  }
  const waiting = registration.waiting;
  if (!waiting) { await check({manual: true}); return; }
  if (isCritical()) { patch({deferred: true}); return; }
  const meta = await waitingMeta(waiting);
  if (!meta) { patch({status: 'error'}); return; }
  try { sessionStorage.setItem(TARGET_KEY, meta.buildId); } catch { /* reload guard is best effort */ }
  patch({deferred: false});
  activate(waiting, 0);
}

/** Asks the waiting worker to activate; reloads when it is active even if controllerchange was not delivered. */
function activate(worker: ServiceWorker, attempt: number): void {
  const done = () => {
    if (reloading) return;
    if (isCritical()) patch({appliedElsewhere: true}); else reloadOnce();
  };
  worker.addEventListener('statechange', () => { if (worker.state === 'activated') done(); });
  worker.postMessage({type: 'SKIP_WAITING'});
  setTimeout(() => {
    if (reloading) return;
    if (worker.state === 'activated') { done(); return; }
    const next = registration?.waiting;
    if (next && attempt < 2) { activate(next, attempt + 1); return; }
    // Chrome can keep the old worker busy and the new one waiting indefinitely (seen in tests after a navigation).
    // Last resort: unregister and reload once; the page loads the deployed build from the network and registers it.
    if (next && !isCritical()) void registration!.unregister().then(reloadOnce, reloadOnce);
  }, 4000);
}

export function dismiss(): void {
  if (updates.get().mandatory) return;
  wantApply = false;
  patch({dismissed: true, deferred: false});
}

/** Starts the cycle: registers /sw.js, checks at start, on return to foreground, periodically and when back online. */
export function startUpdates(): void {
  try {
    const target = sessionStorage.getItem(TARGET_KEY);
    if (target) {
      sessionStorage.removeItem(TARGET_KEY);
      // Reached: confirm once. Not reached (the deployment changed during the reload): report, never reload again.
      if (target === installed.buildId) patch({justUpdated: installed.version});
      else patch({failure: 'L’aggiornamento non è stato completato. Riprova con «Controlla aggiornamenti».'});
    }
  } catch { /* sessionStorage unavailable */ }

  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) {
    patch({status: 'unsupported'});
    addEventListener('load', () => void check({manual: true}));
    critical.subscribe(labels => { if (!labels.length && updates.get().deferred && wantApply) void apply(); });
    return;
  }

  let wasControlled = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only a change of build reloads: the first installation also fires controllerchange (clients.claim()).
    if (!wasControlled) { wasControlled = true; return; }
    if (isCritical()) { patch({appliedElsewhere: true}); return; }
    reloadOnce();
  });

  critical.subscribe(labels => {
    if (labels.length) return;
    const s = updates.get();
    if (s.appliedElsewhere) reloadOnce();
    else if (s.deferred && wantApply) void apply();
  });

  addEventListener('load', async () => {
    try {
      registration = await navigator.serviceWorker.register('/sw.js', {scope: '/', updateViaCache: 'none'});
    } catch {
      patch({status: 'error'});
      return;
    }
    registration.addEventListener('updatefound', () => {
      const worker = registration!.installing;
      worker?.addEventListener('statechange', () => { if (worker.state === 'installed') void evaluateWaiting(); });
    });
    patch({status: 'idle'});
    await evaluateWaiting();
    void check({force: true});
  });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void check(); });
  addEventListener('online', () => void check({force: true}));
  setInterval(() => { if (document.visibilityState === 'visible') void check(); }, AUTO_INTERVAL_MS);
}
