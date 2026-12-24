import {store} from './store';
import {handle} from './social';
import type {SocialList} from './types';

// What deserves a notice inside the app (ADR 0019): a friend request, a match just started with me, an invitation. Each
// is announced once per phone; what is still waiting stays visible in its own screen.
export interface Alert {key: string; kind: 'request' | 'table' | 'invite' | 'declined'; who: string; matchId?: string; format?: '1v1' | '2v2'}

/** Keys shared with the Android background check (NotifyWorker.java), so the same fact never rings twice. */
export function alertsOf(list: SocialList): Alert[] {
  return [
    ...(list.tables ?? []).map((t): Alert => ({key: 'tab:' + t.matchId, kind: 'table', who: t.alias ?? 'Un amico', matchId: t.matchId, format: t.format})),
    ...list.contacts.filter(c => c.relation === 'incoming').map((c): Alert => ({key: 'req:' + handle(c.alias, c.tag), kind: 'request', who: handle(c.alias, c.tag)})),
    ...list.invites.filter(i => i.direction === 'received').map((i): Alert => ({key: 'inv:' + i.id, kind: 'invite', who: i.alias, matchId: i.matchId, format: i.format})),
    ...(list.declined ?? []).map((d): Alert => ({key: 'dec:' + d.id, kind: 'declined', who: d.alias, matchId: d.matchId})),
  ];
}
const KEY = 'balilla.alerts.';
export function seenAlerts(account: string): Set<string> {
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY + account) ?? '[]'); return new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string') : []); } catch { return new Set(); }
}
/** Keeps only what is still waiting: a request withdrawn and sent again is announced again. */
export function saveSeen(account: string, seen: Set<string>, waiting: Alert[]) {
  try { localStorage.setItem(KEY + account, JSON.stringify(waiting.map(a => a.key).filter(k => seen.has(k)))); } catch { /* storage off */ }
}

/** Set by the Android app: whether system notifications can be shown, and how to turn them on. */
export const systemNotices = store<{on: boolean; turnOn: () => void} | null>(null);
/** Android only: tells the background check what has already been shown here. */
export const onAlertsSeen: {fn: ((keys: string[]) => void) | null} = {fn: null};
