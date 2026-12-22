import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';

// Update engine of the Android app (ADR 0024) with a fake installer: when does Android's installer open?
const MIN = 60_000;
const release = (version = '9.9.1', versionCode = 90901, sha = 'a') => ({
  schema: 1, version, versionCode, buildId: `${version}+app.1`, builtAt: 1, commit: null, api: 'v1', compatibleBackend: '*',
  minimumVersion: '0.0.0-0', mandatoryReason: null, changelog: [],
  apk: {url: `https://github.com/matiz311/FrontEndBalilla/releases/download/v${version}/b.apk`, sha256: sha.repeat(64), size: 10},
});

let published: ReturnType<typeof release>;
let status: (e: {status: string}) => void;
let page: {hidden: boolean; dialog: boolean; fields: {type: string; value: string}[]};
let touch: () => void;
let resumed: () => void;
const plugin = {
  info: vi.fn(), download: vi.fn(), install: vi.fn(), openInstallSettings: vi.fn(),
  addListener: vi.fn(async (_: string, cb: typeof status) => { status = cb; }),
};

async function start(path = '/gioca') {
  vi.resetModules();
  vi.stubGlobal('location', {pathname: path, hash: '', search: '', href: `https://localhost${path}`});
  const {updates, apply, dismiss} = await import('../../src/lib/updates');
  const {beginCritical} = await import('../../src/lib/critical');
  const {route} = await import('../../src/lib/router');
  const {startAppUpdates} = await import('../../src/native/updater');
  resumed = startAppUpdates(plugin as never, 'v');
  await vi.advanceTimersByTimeAsync(1);
  return {updates, apply, dismiss, beginCritical, route};
}

beforeEach(() => {
  vi.useFakeTimers();
  published = release();
  page = {hidden: false, dialog: false, fields: []};
  vi.clearAllMocks();
  plugin.info.mockResolvedValue({versionCode: 502, versionName: '0.5.2', canInstall: true, sdk: 36});
  plugin.download.mockResolvedValue({status: 'ready'});
  plugin.install.mockResolvedValue({status: 'installing'});
  vi.stubGlobal('document', {
    get hidden() { return page.hidden; }, activeElement: null, addEventListener: (e: string, fn: () => void) => { if (e === 'pointerdown') touch = fn; },
    querySelector: () => (page.dialog ? {} : null), querySelectorAll: () => page.fields,
  });
  vi.stubGlobal('addEventListener', () => undefined);
  vi.stubGlobal('window', {addEventListener: () => undefined});
  vi.stubGlobal('history', {replaceState: () => undefined, pushState: () => undefined});
  vi.stubGlobal('navigator', {onLine: true});
  vi.stubGlobal('localStorage', {getItem: () => null, setItem: () => undefined});
  vi.stubGlobal('fetch', vi.fn(async () => ({ok: true, text: async () => JSON.stringify(published)})));
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Android update engine', () => {
  it('downloads in silence and only announces the update', async () => {
    const {updates} = await start();
    expect(plugin.download).toHaveBeenCalledTimes(1);
    expect(updates.get().status).toBe('ready');
    await vi.advanceTimersByTimeAsync(MIN / 2);
    expect(plugin.install).not.toHaveBeenCalled();
  });

  it('installs on its own only after a quiet minute', async () => {
    await start();
    await vi.advanceTimersByTimeAsync(50_000); touch();
    await vi.advanceTimersByTimeAsync(50_000);
    expect(plugin.install).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(plugin.install).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a match on screen', '/partita/abc', () => undefined],
    ['a friendly', '/amichevole', () => undefined],
    ['an invite', '/invito', () => undefined],
    ['a dialog', '/gioca', () => { page.dialog = true; }],
    ['a field being filled in', '/squadre', () => { page.fields = [{type: 'text', value: 'Leoni'}]; }],
    ['the app in the background', '/gioca', () => { page.hidden = true; }],
  ])('never installs on its own with %s', async (_, path, set) => {
    await start(path); set();
    await vi.advanceTimersByTimeAsync(30 * MIN);
    expect(plugin.install).not.toHaveBeenCalled();
  });

  it('never installs during a critical operation, then waits for a quiet minute', async () => {
    const {beginCritical} = await start();
    const end = beginCritical('partita');
    await vi.advanceTimersByTimeAsync(30 * MIN);
    end();
    await vi.advanceTimersByTimeAsync(50_000);
    expect(plugin.install).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20_000);
    expect(plugin.install).toHaveBeenCalledTimes(1);
  });

  it('«Aggiorna ora» installs at once, or when the activity in progress ends', async () => {
    const {apply, beginCritical, updates} = await start();
    const end = beginCritical('passkey');
    await apply();
    expect(updates.get().deferred).toBe(true);
    await vi.advanceTimersByTimeAsync(5 * MIN);
    expect(plugin.install).not.toHaveBeenCalled();
    end();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(plugin.install).toHaveBeenCalledTimes(1);
  });

  it('a match started while the permission is read stops the installation', async () => {
    const {apply, beginCritical, updates} = await start();
    plugin.info.mockImplementation(async () => { beginCritical('partita'); return {versionCode: 502, canInstall: true}; });
    await apply();
    expect(plugin.install).not.toHaveBeenCalled();
    expect(updates.get().deferred).toBe(true);
  });

  it('«Più tardi» lasts through later checks of the same version, not of a newer one', async () => {
    const {dismiss, updates} = await start();
    dismiss();
    await vi.advanceTimersByTimeAsync(45 * MIN);
    expect(plugin.install).not.toHaveBeenCalled();
    expect(updates.get()).toMatchObject({status: 'ready', dismissed: true});
    published = release('9.9.2', 90902, 'b');
    page.hidden = false;
    await vi.advanceTimersByTimeAsync(10 * MIN);
    expect(plugin.download).toHaveBeenCalledTimes(2);
    expect(updates.get().available?.version).toBe('9.9.2');
  });

  it('a refusal in Android is not asked again without a tap', async () => {
    const {apply, updates} = await start();
    await apply();
    status({status: 'failed'});
    expect(updates.get().status).toBe('error');
    await vi.advanceTimersByTimeAsync(60 * MIN);
    expect(plugin.install).toHaveBeenCalledTimes(1);
    expect(plugin.download).toHaveBeenCalledTimes(1);
    await apply();
    expect(plugin.install).toHaveBeenCalledTimes(2);
  });

  it('retries a failed download by itself', async () => {
    plugin.download.mockResolvedValueOnce({status: 'failed', message: 'HTTP 500'});
    const {updates} = await start();
    expect(updates.get().status).toBe('error');
    await vi.advanceTimersByTimeAsync(MIN + 1);
    expect(updates.get().status).toBe('ready');
  });

  it('asks for the permission and goes on when the player comes back with it', async () => {
    const {apply, updates} = await start();
    plugin.info.mockResolvedValueOnce({versionCode: 502, canInstall: false});
    await apply();
    expect(updates.get().status).toBe('permission');
    resumed();
    await vi.advanceTimersByTimeAsync(1);
    expect(plugin.install).toHaveBeenCalledTimes(1);
  });
});
