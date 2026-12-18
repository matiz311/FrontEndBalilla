import type {Team} from '../types';

// Scoreboard kept on the phones only (ADR 0006). The phone that created the match orders every goal (star
// topology): each goal has an id chosen by the phone that scored it, so a message repeated after a reconnection
// is counted once. The scorer is the player of the phone that records the goal (owner decision, issue #6).

export interface Goal {id: string; team: Team; delta: 1 | -1; by: string; ownGoal: boolean; undo?: string}
export interface Board {a: number; b: number; seq: number; locked: boolean; goals: Goal[]}

export const MAX_GOALS = 99;
export const emptyBoard = (): Board => ({a: 0, b: 0, seq: 0, locked: false, goals: []});

/** The board after a goal; the same board for a goal already counted; null when refused (locked or outside 0..99). */
export function applyGoal(board: Board, goal: Goal): Board | null {
  if (!isGoal(goal)) return null;
  if (board.goals.some(g => g.id === goal.id)) return board;
  if (board.locked) return null;
  if (goal.undo) {
    const target = board.goals.find(g => g.id === goal.undo);
    if (!target || target.by !== goal.by || target.undo || board.goals.some(g => g.undo === goal.undo) ||
        target.team !== goal.team || target.delta !== -goal.delta || target.ownGoal !== goal.ownGoal) return null;
  }
  const key = goal.team === 'A' ? 'a' : 'b';
  const value = board[key] + goal.delta;
  if (value < 0 || value > MAX_GOALS) return null;
  return {...board, [key]: value, seq: board.seq + 1, goals: [...board.goals, goal]};
}

/** Own goals of a player: they go into that player's private declaration. */
export const ownGoalsOf = (board: Board, playerId: string) =>
  board.goals.reduce((n, g) => n + (g.by === playerId && g.ownGoal ? g.delta : 0), 0);

/** Last goal of a player that can still be undone. */
export function lastUndoable(board: Board, playerId: string): Goal | null {
  for (let i = board.goals.length - 1; i >= 0; i--) {
    const g = board.goals[i]!;
    if (g.by !== playerId || g.undo) continue;
    if (board.goals.some(x => x.undo === g.id)) continue;
    return g;
  }
  return null;
}

export const undoOf = (g: Goal, id: string): Goal => ({id, team: g.team, delta: g.delta === 1 ? -1 : 1, by: g.by, ownGoal: g.ownGoal, undo: g.id});

/** Rebuilds a board from its goals, checking every step: a board received from another phone is never trusted as is. */
export function replay(goals: unknown, locked: unknown): Board | null {
  if (!Array.isArray(goals) || goals.length > 2000 || typeof locked !== 'boolean') return null;
  let board = emptyBoard();
  for (const g of goals) {
    if (!isGoal(g)) return null;
    const next = applyGoal(board, g);
    if (!next || next === board) return null;
    board = next;
  }
  return {...board, locked};
}

export function isGoal(g: unknown): g is Goal {
  const x = g as Goal;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x.id) &&
    (x.team === 'A' || x.team === 'B') && (x.delta === 1 || x.delta === -1) && typeof x.by === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/.test(x.by) && typeof x.ownGoal === 'boolean' &&
    (x.undo === undefined || (typeof x.undo === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x.undo)));
}

export const goalId = () => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
