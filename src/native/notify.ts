import {registerPlugin} from '@capacitor/core';
import {App} from '@capacitor/app';
import {api} from '../lib/api';
import {apiBase} from '../lib/platform';
import {session, sessionEnd} from '../lib/session';

// Notifications with the app closed, without third-party services (BackendBalilla ADR 0028). Once signed in, the app
// asks the server for a read-only notify token and hands it to the Android background check (WorkManager, every 15
// minutes). On sign-out the check stops and the token is revoked.
interface State {enabled: boolean; permission: boolean}
const bridge = registerPlugin<{
  enable(o: {token: string; url: string}): Promise<State>;
  disable(): Promise<State>;
  status(): Promise<State>;
}>('BalillaNotify');

const OWNER = 'balilla.notify.account';
let busy = false;
async function ensure(): Promise<void> {
  const s = session.get();
  if (!s || busy || !/^https:\/\//.test(apiBase())) return;
  busy = true;
  try {
    // Another account on this phone: its token must not keep notifying the previous one.
    const owner = localStorage.getItem(OWNER);
    if ((await bridge.status()).enabled && owner === s.accountId) return;
    const {token} = await api.notifyCreate(s.sessionToken);
    await bridge.enable({token, url: apiBase().replace(/\/+$/, '')});
    localStorage.setItem(OWNER, s.accountId);
  } catch { /* older server, no plugin or offline: tried again at the next start or return */ } finally { busy = false; }
}

export function startNotifications(): void {
  session.subscribe(s => { if (s) void ensure(); });
  sessionEnd.subscribe(end => {
    if (end !== 'logout') return;
    try { localStorage.removeItem(OWNER); } catch { /* storage off */ }
    void bridge.disable().catch(() => undefined);
  });
  void App.addListener('resume', () => void ensure());
  void ensure();
}
