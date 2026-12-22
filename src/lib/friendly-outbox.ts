import type {FriendlyMatch} from './types';

// Friendly matches kept on this phone until the service has them: the one being played and the results still to send.
// Every key belongs to one account, so a result never ends up in the log of somebody else who signs in on the phone.
const CURRENT = 'balilla.friendly.current', UNSENT = 'balilla.friendly.unsent';

/** Up to 0.5.2 the keys had no account: the first account that opens the screen takes over what they hold, once. */
function adopt(base: string, account: string): string {
  const key = `${base}.${account}`;
  try {
    const old = localStorage.getItem(base);
    if (old !== null && localStorage.getItem(key) === null) { localStorage.setItem(key, old); localStorage.removeItem(base); }
  } catch { /* storage off or full: the old key stays for the next time */ }
  return key;
}
function read<T>(key: string, fallback: T): T {
  try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; }
}
/** False when the phone could not keep the value. */
function write(key: string, v: unknown): boolean {
  try { if (v === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); return true; } catch { return false; }
}

export const currentFriendly = <T,>(account: string): T | null => read<T | null>(adopt(CURRENT, account), null);
export const keepCurrent = (account: string, v: unknown) => write(adopt(CURRENT, account), v);

export function unsentFriendly(account: string): FriendlyMatch[] {
  const v = read<unknown>(adopt(UNSENT, account), []);
  return Array.isArray(v) ? v as FriendlyMatch[] : [];
}
const keepUnsent = (account: string, list: FriendlyMatch[]) => write(adopt(UNSENT, account), list.length ? list : null);
export const queueFriendly = (account: string, f: FriendlyMatch) =>
  keepUnsent(account, [...unsentFriendly(account).filter(x => x.id !== f.id), f]);
export function dropFriendly(account: string, ids: string[]): void {
  keepUnsent(account, unsentFriendly(account).filter(x => !ids.includes(x.id)));
}

/**
 * Sends what is waiting. The list is read again after every answer, so a result queued meanwhile is never overwritten.
 * `refused`: results the service answered it cannot take. They stay on the phone until the player removes them.
 */
export async function sendFriendly(account: string, send: (f: FriendlyMatch) => Promise<unknown>, refusedBy: (e: unknown) => boolean): Promise<{waiting: number; refused: string[]}> {
  const refused: string[] = [];
  for (const f of unsentFriendly(account)) {
    try { await send(f); dropFriendly(account, [f.id]); } catch (e) { if (refusedBy(e)) refused.push(f.id); }
  }
  return {waiting: unsentFriendly(account).filter(f => !refused.includes(f.id)).length, refused};
}
