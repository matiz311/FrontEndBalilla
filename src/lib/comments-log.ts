// Comments on the other players of a match (owner decision of 19/12/2026). The server keeps one comment, on an opponent,
// inside the signed declaration; the others stay on this device until the contract accepts them
// (docs/adr/0009-commenti-giocatori.md). The app keeps them across restarts, the PWA only in memory.

export interface PlayerComment {matchId: string; playerId: string; alias: string; text: string; sent: boolean; at: number}

const KEY = 'balilla.comments';
const MAX = 400;
const persistent = import.meta.env.VITE_NATIVE === '1';
let memory: PlayerComment[] = [];

export function readComments(): PlayerComment[] {
  if (!persistent) return [...memory];
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as PlayerComment[]; } catch { return []; }
}

/** Replaces the comments of one match with the ones written before signing; empty ones are not kept. */
export function recordComments(matchId: string, items: Array<Omit<PlayerComment, 'matchId' | 'at'>>, now = Date.now()) {
  const kept = readComments().filter(c => c.matchId !== matchId);
  const next = [...kept, ...items.filter(i => i.text).map(i => ({...i, matchId, at: now}))].slice(-MAX);
  if (!persistent) { memory = next; return; }
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
}

export const commentsOn = (playerId: string, list = readComments()) => list.filter(c => c.playerId === playerId);
