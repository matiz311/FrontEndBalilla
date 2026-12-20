// Comments on the other players of a match (owner decision of 19/12/2026). The server keeps one comment, on an opponent,
// inside the signed declaration; the others stay on this device until the contract accepts them
// (docs/adr/0009-commenti-giocatori.md). The app keeps them across restarts, the PWA only in memory.

export interface PlayerComment {matchId: string; playerId: string; alias: string; text: string; sent: boolean; at: number}

const KEY = 'balilla.comments';
const MAX = 400;
const persistent = import.meta.env.VITE_NATIVE === '1';
let memory: PlayerComment[] = [];
/** Matches whose comments the device refused to store, to tell the player after signing. */
const unsaved = new Set<string>();
export const commentsUnsaved = (matchId: string) => unsaved.has(matchId);

export function readComments(): PlayerComment[] {
  if (!persistent) return [...memory];
  // Stored data is never trusted to have the right shape: a broken value must not stop a signature.
  try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter(isComment) : []; } catch { return []; }
}

/**
 * Replaces the comments of one match with the ones written before signing; empty ones are not kept. Over the cap the
 * comments already sent with a declaration go first, oldest first: one that exists only here is dropped last.
 * Returns false when the device refused to store them, so the caller can say so without stopping the signature.
 */
export function recordComments(matchId: string, items: Array<Omit<PlayerComment, 'matchId' | 'at'>>, now = Date.now()): boolean {
  const all = [...readComments().filter(c => c.matchId !== matchId), ...items.filter(i => i.text).map(i => ({...i, matchId, at: now}))];
  const next = trim(all);
  if (!persistent) { memory = next; return true; }
  try { localStorage.setItem(KEY, JSON.stringify(next)); unsaved.delete(matchId); return true; }
  catch { unsaved.add(matchId); return false; }
}

export function trim(list: PlayerComment[], max = MAX): PlayerComment[] {
  let excess = list.length - max;
  if (excess <= 0) return list;
  const drop = new Set<PlayerComment>();
  for (const c of list) { if (excess === 0) break; if (c.sent) { drop.add(c); excess--; } }
  for (const c of list) { if (excess === 0) break; if (!drop.has(c)) { drop.add(c); excess--; } }
  return list.filter(c => !drop.has(c));
}

const isComment = (c: unknown): c is PlayerComment => {
  const x = c as PlayerComment;
  return !!x && typeof x === 'object' && typeof x.matchId === 'string' && typeof x.playerId === 'string' && typeof x.text === 'string' && typeof x.sent === 'boolean';
};

/** Marks as sent the comment that left with a signed declaration; a failed or cancelled signature leaves it unsent. */
export function markSent(matchId: string, playerId: string): boolean {
  const list = readComments();
  const next = list.map(c => c.matchId === matchId ? {...c, sent: c.playerId === playerId} : c);
  if (!persistent) { memory = next; return true; }
  try { localStorage.setItem(KEY, JSON.stringify(next)); return true; } catch { return false; }
}

export const commentsOn = (playerId: string, list = readComments()) => list.filter(c => c.playerId === playerId);
