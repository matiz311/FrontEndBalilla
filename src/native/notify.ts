import {registerPlugin} from '@capacitor/core';
import {App} from '@capacitor/app';
import {api} from '../lib/api';
import {apiBase} from '../lib/platform';
import {beforeLogout, session, sessionEnd} from '../lib/session';

// Notifications with the app closed, without third-party services (BackendBalilla ADR 0028). Once signed in, the app
// asks the server for a read-only notify token and hands it to the Android background check (WorkManager, every 15
// minutes). On sign-out the check stops and the token is revoked.
import {onAlertsSeen, systemNotices} from '../lib/alerts';

interface State {enabled: boolean; permission: boolean}
const bridge = registerPlugin<{
  enable(o: {token: string; url: string}): Promise<State>;
  disable(): Promise<State>;
  status(): Promise<State>;
  /** Checks a few times in the minutes after the app is left: that is when a friend at the table acts. */
  watch(): Promise<void>;
  /** Already announced inside the app: the background check stays quiet about them. */
  seen(o: {keys: string[]}): Promise<void>;
  /** Asks for the permission, or opens the phone's settings when Android no longer lets the app ask. */
  turnOn(): Promise<State>;
}>('BalillaNotify');

const OWNER = 'balilla.notify.account', TOKEN = 'balilla.notify.token';
let busy = false;
const show = (s: State) => systemNotices.set({on: s.permission, turnOn: () => { void bridge.turnOn().then(show, () => undefined); }});
async function ensure(): Promise<void> {
  const s = session.get();
  if (!s || busy || !/^https:\/\//.test(apiBase())) return;
  busy = true;
  try {
    // Another account on this phone: its token must not keep notifying the previous one.
    const owner = localStorage.getItem(OWNER);
    const now = await bridge.status();
    show(now);
    if (now.enabled && owner === s.accountId) return;
    const {token} = await api.notifyCreate(s.sessionToken);
    show(await bridge.enable({token, url: apiBase().replace(/\/+$/, '')}));
    localStorage.setItem(OWNER, s.accountId);
    localStorage.setItem(TOKEN, token);   // read-only token, kept to revoke it on logout
  } catch { /* older server, no plugin or offline: tried again at the next start or return */ } finally { busy = false; }
}

/** Only this phone's token: the player's other phones keep their notices. */
async function revoke(sessionToken: string): Promise<void> {
  const token = localStorage.getItem(TOKEN);
  if (token && navigator.onLine) await api.notifyRevoke(sessionToken, token);
}

export function startNotifications(): void {
  beforeLogout.fn = revoke;
  session.subscribe(s => { if (s) void ensure(); });
  sessionEnd.subscribe(end => {
    if (end !== 'logout') return;
    try { localStorage.removeItem(OWNER); localStorage.removeItem(TOKEN); } catch { /* storage off */ }
    void bridge.disable().catch(() => undefined);
  });
  onAlertsSeen.fn = keys => { void bridge.seen({keys}).catch(() => undefined); };
  void App.addListener('pause', () => { if (session.get()) void bridge.watch().catch(() => undefined); });
  void App.addListener('resume', () => void ensure());
  void ensure();
}
