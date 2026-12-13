import {useEffect, useState} from 'preact/hooks';

/** Minimal observable value. Session and drafts live only in memory (docs/ARCHITECTURE.md, "Dati e cache"). */
export interface Store<T> {get(): T; set(value: T): void; subscribe(fn: (value: T) => void): () => void}

export function store<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<(value: T) => void>();
  return {
    get: () => value,
    set(next) { value = next; for (const fn of [...listeners]) fn(value); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

export function useStore<T>(s: Store<T>): T {
  const [value, setValue] = useState(s.get());
  useEffect(() => { setValue(s.get()); return s.subscribe(setValue); }, [s]);
  return value;
}
