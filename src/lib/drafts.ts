import {beginCritical} from './critical';
import {liveSessions} from './p2p/session';
import type {DeclarationInput} from './types';

// In-memory state that must survive navigation inside the session, never persisted:
// - the declaration input, reused as-is after a lost /submissions or /confirm answer (the server keeps the first draft);
// - the invite tokens created by the match author, shown again while still valid.
const declarations = new Map<string, {input: DeclarationInput; expiresAt: number}>();
const invites = new Map<string, {token: string; expiresAt: number}>();

// An unsent declaration is a critical operation: an update waits until it is signed or the match is closed. A draft
// ends with the declaration window of its match, so a match that expires or closes never blocks updates forever.
let endDraft: (() => void) | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const syncDraft = (now = Date.now()) => {
  for (const [id, d] of declarations) if (d.expiresAt <= now) declarations.delete(id);
  if (timer) { clearTimeout(timer); timer = null; }
  if (declarations.size) {
    if (!endDraft) endDraft = beginCritical('dichiarazione');
    const next = Math.min(...[...declarations.values()].map(d => d.expiresAt));
    timer = setTimeout(() => syncDraft(), Math.min(Math.max(next - now, 0) + 1000, 2 ** 31 - 1));
  } else if (endDraft) { endDraft(); endDraft = null; }
};

export const drafts = {
  get: (matchId: string, now = Date.now()) => {
    const d = declarations.get(matchId);
    return d && d.expiresAt > now ? d.input : undefined;
  },
  /** Keeps the input until the match stops accepting declarations (its expiresAt). */
  set: (matchId: string, input: DeclarationInput, expiresAt: number) => { declarations.set(matchId, {input, expiresAt}); syncDraft(); },
  clear: (matchId: string) => { declarations.delete(matchId); syncDraft(); },
  /** Test helper: re-evaluates expiry at a given instant. */
  sweep: (now: number) => syncDraft(now),
};

const key = (matchId: string, team: string, slot: number) => `${matchId}:${team}${slot}`;
export const inviteTokens = {
  get(matchId: string, team: string, slot: number, now = Date.now()) {
    const v = invites.get(key(matchId, team, slot));
    return v && v.expiresAt > now ? v : undefined;
  },
  set: (matchId: string, team: string, slot: number, v: {token: string; expiresAt: number}) => invites.set(key(matchId, team, slot), v),
  clear: (matchId: string, team: string, slot: number) => invites.delete(key(matchId, team, slot)),
};

export function clearAll(): void { declarations.clear(); invites.clear(); liveSessions.endAll(); syncDraft(); }
