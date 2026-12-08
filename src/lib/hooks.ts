import {useCallback, useEffect, useRef, useState} from 'preact/hooks';
import {ApiError} from './api';
import {activeToken, clearSession} from './session';
import type {Page} from './types';

/** Runs an authenticated call; a 401 or an expired session closes the in-memory session (the app returns to access). */
export async function authed<T>(fn: (token: string) => Promise<T>): Promise<T> {
  const token = activeToken();
  if (!token) { clearSession('expired'); throw new ApiError(401, 'unauthorized'); }
  try {
    return await fn(token);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) clearSession('expired');
    throw e;
  }
}

/** Loads a resource and exposes reload; keeps the last good value while reloading. */
export function useResource<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const reload = useCallback(async () => {
    const id = ++seq.current;
    setLoading(true);
    try {
      const value = await load();
      if (id === seq.current) { setData(value); setError(null); }
    } catch (e) {
      if (id === seq.current) setError(e);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, deps);
  useEffect(() => { reload(); }, [reload]);
  return {data, error, loading, reload, setData};
}

/** Cursor pagination: passes nextCursor as cursor for the next page of the same view and stops at null. */
export function usePaged<T>(load: (cursor: string | null) => Promise<Page<T>>, deps: unknown[]) {
  const [items, setItems] = useState<T[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const seq = useRef(0);
  const fetchPage = useCallback(async (from: string | null, reset: boolean) => {
    const id = ++seq.current;
    setLoading(true); setError(null);
    try {
      const page = await load(from);
      if (id !== seq.current) return;
      setItems(prev => reset ? page.items : [...prev, ...page.items]);
      setCursor(page.nextCursor); setDone(page.nextCursor === null);
    } catch (e) {
      if (id === seq.current) setError(e);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, deps);
  const reload = useCallback(() => fetchPage(null, true), [fetchPage]);
  useEffect(() => { reload(); }, [reload]);
  const more = useCallback(() => { if (!done && cursor) fetchPage(cursor, false); }, [cursor, done, fetchPage]);
  return {items, more, done, loading, error, reload};
}
