import type {Team} from './types';

// Reading of the live score for the players (DESIGN.md, «Pallottoliere»). A game is played to 10; from 9 all it goes to
// advantages, with no limit, until one team leads by 2. This only guides the table: the declaration still accepts any
// result the server accepts (changing that needs an ADR coordinated with BackendBalilla).
export const TARGET = 10;
export const BEADS = 10;

export type GameState =
  | {kind: 'open'}
  | {kind: 'matchPoint'; leader: Team}
  | {kind: 'deuce'}
  | {kind: 'advantage'; leader: Team}
  | {kind: 'won'; leader: Team};

export function gameState(a: number, b: number): GameState {
  const hi = Math.max(a, b), lo = Math.min(a, b);
  const leader: Team = a > b ? 'A' : 'B';
  if (hi >= TARGET && hi - lo >= 2) return {kind: 'won', leader};
  if (a >= TARGET - 1 && b >= TARGET - 1) return a === b ? {kind: 'deuce'} : {kind: 'advantage', leader};
  if (hi === TARGET - 1) return {kind: 'matchPoint', leader};
  return {kind: 'open'};
}

/** Beads on the rod: every 10 goals become one «10» block and the rod starts again. */
export function abacus(goals: number): {tens: number; scored: number; free: number} {
  const n = Math.max(0, Math.floor(goals));
  const scored = n % BEADS;
  return {tens: Math.floor(n / BEADS), scored, free: BEADS - scored};
}

export function stateText(s: GameState, label: (t: Team) => string): string | null {
  switch (s.kind) {
    case 'won': return `Vince la ${label(s.leader)}. Ora dichiarate il risultato.`;
    case 'deuce': return 'Ai vantaggi: vince chi va avanti di 2.';
    case 'advantage': return `Vantaggio ${label(s.leader)}: manca un gol.`;
    case 'matchPoint': return `Palla partita per la ${label(s.leader)}.`;
    default: return null;
  }
}
