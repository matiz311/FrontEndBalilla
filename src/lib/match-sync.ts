import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {api, ApiError} from './api';
import {authed} from './hooks';
import type {MatchDetail, MatchStatus} from './types';
import {beforeInvite, nextRead} from './match-traffic';
import {useStore} from './store';
import {invalidateMatches} from './views';

const LIVE_STATES = new Set<MatchStatus>(['invited', 'paired', 'pending']);
export const shouldSync = (m: Pick<MatchDetail, 'status'> | null | undefined) => !!m && LIVE_STATES.has(m.status);

export type SyncState = 'live' | 'offline' | 'slowed' | 'idle';

/**
 * Keeps the server state of a match up to date without «Aggiorna»: one read at a time, only while the match can still
 * change, the view is visible and the phone is online; immediately when the view comes back to the foreground, the
 * network returns or another phone sends a hint. Failed reads (network, 429, 503) slow down and the last good detail
 * stays on screen. Background reads never show a spinner.
 */
export function useMatchSync(matchId: string, linked = false) {
  const unshared = useStore(beforeInvite) === matchId;
  const [data, setData] = useState<MatchDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);     // first load or a manual refresh
  const [failures, setFailures] = useState(0);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);

  const dataRef = useRef<MatchDetail | null>(null);
  const inFlight = useRef(false);
  const again = useRef(false);                       // a read was requested while another was running
  const linkedRef = useRef(linked);
  linkedRef.current = linked;
  const failuresRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);
  const currentId = useRef(matchId);
  currentId.current = matchId;
  const readRef = useRef<(manual: boolean) => Promise<MatchDetail | null>>(async () => null);
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine);

  const commit = (next: MatchDetail | null) => { dataRef.current = next; setData(next); };

  const schedule = useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    const m = dataRef.current;
    if (!alive.current || !navigator.onLine || document.visibilityState !== 'visible') return;
    const delay = m ? nextRead(m, linkedRef.current, failuresRef.current, Date.now(), beforeInvite.get() === m.matchId)
      : failuresRef.current ? Math.min(60_000, 5000 * 2 ** failuresRef.current) : null;
    if (delay === null) return;
    timer.current = setTimeout(() => { timer.current = null; void readRef.current(false); }, delay);
  }, []);

  const read = useCallback(async (manual: boolean): Promise<MatchDetail | null> => {
    if (inFlight.current) { again.current = true; return dataRef.current; }
    if (!manual && !navigator.onLine) { schedule(); return dataRef.current; }
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    inFlight.current = true;
    if (manual || !dataRef.current) setLoading(true);
    try {
      const next = await authed(t => api.match(t, matchId));
      if (!alive.current || currentId.current !== matchId) return next;   // the view moved to another match
      const prior = dataRef.current;
      if (!prior || next.status !== prior.status || next.expiresAt !== prior.expiresAt) {
        invalidateMatches(next.status === 'confirmed' || next.status === 'voided');
      }
      commit(next);
      failuresRef.current = 0; setFailures(0); setError(null); setSyncedAt(Date.now());
      return next;
    } catch (e) {
      if (!alive.current || currentId.current !== matchId) { if (manual) throw e; return null; }
      setError(e);
      const transient = e instanceof ApiError && (e.network || e.status === 429 || e.status === 503);
      if (transient) { failuresRef.current++; setFailures(failuresRef.current); }
      else if (e instanceof ApiError && (e.status === 401 || e.status === 404)) { failuresRef.current = 0; }
      if (manual) throw e;
      return dataRef.current;
    } finally {
      inFlight.current = false;
      if (alive.current) {
        setLoading(false);
        if (again.current) { again.current = false; void readRef.current(false); } else schedule();
      }
    }
  }, [matchId, schedule]);
  readRef.current = read;

  const refresh = useCallback(() => { void read(false); }, [read]);
  /** «Aggiorna»: shows the spinner and the error of this read. */
  const refreshNow = useCallback(() => read(true).catch(() => null), [read]);

  useEffect(() => {
    alive.current = true;
    failuresRef.current = 0; commit(null);
    void read(false);
    const resume = () => {
      setOnline(navigator.onLine);
      if (document.visibilityState === 'visible' && (!dataRef.current || shouldSync(dataRef.current) || dataRef.current.status === 'confirmed')) {
        failuresRef.current = 0;
        if (!inFlight.current) void readRef.current(false);
      } else schedule();
    };
    const offline = () => { setOnline(false); schedule(); };
    document.addEventListener('visibilitychange', resume);
    addEventListener('online', resume);
    addEventListener('offline', offline);
    return () => {
      alive.current = false;
      if (beforeInvite.get() === matchId) beforeInvite.set(null);
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', resume);
      removeEventListener('online', resume);
      removeEventListener('offline', offline);
    };
  }, [matchId]);

  // A state that can still change (for example pending after a sign) keeps the timer going; a final one stops it.
  useEffect(() => { if (!inFlight.current) schedule(); }, [data?.status, data?.expiresAt, data?.submittedByMe, linked, unshared, schedule]);

  // Never apply a late renewal to a newer server snapshot or an already closed match.
  const renew = useCallback((before: MatchDetail, expiresAt: number) => {
    if (!alive.current || dataRef.current !== before || before.status !== 'pending') return;
    commit({...before, expiresAt});
    invalidateMatches();
  }, []);

  /** A change this phone has just saved, shown at once; the next read confirms it. */
  const patch = useCallback((part: Partial<MatchDetail>) => {
    if (!alive.current || !dataRef.current) return;
    commit({...dataRef.current, ...part});
    invalidateMatches();
  }, []);

  const state: SyncState = !shouldSync(data) ? 'idle' : !online ? 'offline' : failures > 0 ? 'slowed' : 'live';
  return {data, error, loading, refresh, refreshNow, state, online, syncedAt, renew, patch};
}
