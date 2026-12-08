import type {DeclarationInput} from './types';

// In-memory state that must survive navigation inside the session, never persisted:
// - the declaration input, reused as-is after a lost /submissions or /confirm answer (the server keeps the first draft);
// - the invite tokens created by the match author, shown again while still valid.
const declarations = new Map<string, DeclarationInput>();
const invites = new Map<string, {token: string; expiresAt: number}>();

export const drafts = {
  get: (matchId: string) => declarations.get(matchId),
  set: (matchId: string, input: DeclarationInput) => declarations.set(matchId, input),
  clear: (matchId: string) => declarations.delete(matchId),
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

export function clearAll(): void { declarations.clear(); invites.clear(); }
