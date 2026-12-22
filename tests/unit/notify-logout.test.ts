import {beforeEach, expect, it, vi} from 'vitest';

const bridge = {status: vi.fn(async () => ({enabled: false, permission: true})), enable: vi.fn(async () => ({enabled: true, permission: true})),
  disable: vi.fn(async () => ({enabled: false, permission: true}))};
vi.mock('@capacitor/core', () => ({registerPlugin: () => bridge}));
vi.mock('@capacitor/app', () => ({App: {addListener: vi.fn()}}));
vi.mock('../../src/lib/platform', () => ({apiBase: () => 'https://balilla.test/v1'}));
const api = {notifyCreate: vi.fn(async () => ({token: 'notify.finto'})), notifyRevoke: vi.fn(async () => ({revoked: 1}))};
vi.mock('../../src/lib/api', () => ({api}));

const data = new Map<string, string>();
beforeEach(() => {
  vi.stubGlobal('localStorage', {getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); }});
  vi.stubGlobal('navigator', {onLine: true});
});

it('all’uscita revoca il gettone di questo telefono e lo dimentica', async () => {
  const {beforeLogout, clearSession, session} = await import('../../src/lib/session');
  (await import('../../src/native/notify')).startNotifications();
  session.set({accountId: 'ann', sessionToken: 's', expiresAt: Date.now() + 60_000} as never);
  await vi.waitFor(() => expect(data.get('balilla.notify.token')).toBe('notify.finto'));
  await beforeLogout.fn!('s');
  expect(api.notifyRevoke).toHaveBeenCalledWith('s', 'notify.finto');
  clearSession('logout');
  expect([data.size, bridge.disable.mock.calls.length]).toEqual([0, 1]);
});
