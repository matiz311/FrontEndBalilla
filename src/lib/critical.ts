import {useEffect} from 'preact/hooks';
import {store} from './store';

// Operations that a reload must not interrupt: passkey ceremonies, API mutations in flight, a match being played,
// an unsent declaration, an invite being accepted, a device transfer, a recovery code not yet saved. The app keeps
// these states in memory only, so an update waits until they end instead of persisting them.
const active = new Map<number, string>();
let next = 0;
export const critical = store<string[]>([]);

const publish = () => critical.set([...new Set(active.values())]);

export function beginCritical(label: string): () => void {
  const id = ++next;
  active.set(id, label);
  publish();
  let done = false;
  return () => { if (!done) { done = true; active.delete(id); publish(); } };
}

export async function duringCritical<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const end = beginCritical(label);
  try { return await fn(); } finally { end(); }
}

/** Marks the component's state as critical while `on` is true. */
export function useCritical(on: boolean, label: string): void {
  useEffect(() => (on ? beginCritical(label) : undefined), [on, label]);
}

export const isCritical = () => critical.get().length > 0;
