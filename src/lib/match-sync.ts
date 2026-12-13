import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {api, ApiError} from './api';
import {authed} from './hooks';
import {acceptRead, shouldSync, syncInterval} from './live';
import type {MatchDetail, ScoreChanged} from './types';

export type SyncState = 'live' | 'offline' | 'slowed' | 'idle';

/**
 * Keeps a match in sync on every phone of the table without «Aggiorna»: one read at a time, every 3 s (single) or
 * 5 s (double) while the match can still change, the view is visible and the phone is online; immediately when the
 * view comes back to the foreground or the network returns. Failed reads (network, 429, 503) double the delay up to
 * 30 s and the last good detail stays on screen. Background reads never show a spinner.
 */
export function useMatchSync(matchId: string) {
  const [data, setData] = useState<MatchDetail | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);     // first load or a manual refresh
  const [failures, setFailures] = useState(0);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);

  const dataRef = useRef<MatchDetail | null>(null);
  const inFlight = useRef(false);
  const again = useRef(false);                       // a read was requested while another was running
  const generation = useRef(0);                      // moves on with every applied score change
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
    if (!alive.current || !shouldSync(m) || document.visibilityState !== 'visible') return;
    timer.current = setTimeout(() => { timer.current = null; void readRef.current(false); }, syncInterval(m!.format, failuresRef.current));
  }, []);

  const read = useCallback(async (manual: boolean): Promise<MatchDetail | null> => {
    if (inFlight.current) { again.current = true; return dataRef.current; }
    if (!manual && !navigator.onLine) { schedule(); return dataRef.current; }
    inFlight.current = true;
    if (manual || !dataRef.current) setLoading(true);
    const started = generation.current;
    try {
      const next = await authed(t => api.match(t, matchId));
      if (!alive.current || currentId.current !== matchId) return next;   // the view moved to another match
      if (acceptRead(dataRef.current, next, started, generation.current)) commit(next);
      else again.current = true;                    // superseded by a score change: read once more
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

  /** Applies the answer of a score change at once; reads that started before it are discarded. */
  const applyScore = useCallback((r: ScoreChanged) => {
    generation.current++;
    const m = dataRef.current;
    if (m && m.matchId === r.matchId && m.status === 'pending') commit({...m, live: r.live, expiresAt: r.expiresAt});
    setSyncedAt(Date.now());
  }, []);

  const refresh = useCallback(() => { void read(false); }, [read]);
  /** «Aggiorna»: shows the spinner and the error of this read. */
  const refreshNow = useCallback(() => read(true).catch(() => null), [read]);

  useEffect(() => {
    alive.current = true;
    generation.current = 0; failuresRef.current = 0; commit(null);
    void read(false);
    const resume = () => {
      setOnline(navigator.onLine);
      if (document.visibilityState === 'visible') { failuresRef.current = 0; void readRef.current(false); } else schedule();
    };
    const offline = () => setOnline(false);
    document.addEventListener('visibilitychange', resume);
    addEventListener('online', resume);
    addEventListener('offline', offline);
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener('visibilitychange', resume);
      removeEventListener('online', resume);
      removeEventListener('offline', offline);
    };
  }, [matchId]);

  // A state that can still change (for example pending after a sign) keeps the timer going; a final one stops it.
  useEffect(() => { if (!inFlight.current) schedule(); }, [data?.status, schedule]);

  const state: SyncState = !shouldSync(data) ? 'idle' : !online ? 'offline' : failures > 0 ? 'slowed' : 'live';
  return {data, error, loading, refresh, refreshNow, applyScore, state, online, syncedAt, setData: commit};
}
