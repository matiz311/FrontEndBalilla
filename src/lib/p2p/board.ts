import type {Team} from '../types';

// Scoreboard kept on the phones only (ADR 0006). The phone that created the match orders every goal (star
// topology): each goal has an id chosen by the phone that scored it, so a message repeated after a reconnection
// is counted once. The scorer is the player of the phone that records the goal (owner decision, issue #6).

export interface Goal {id: string; team: Team; delta: 1 | -1; by: string; ownGoal: boolean; undo?: string}
/**
 * A goal discussed at the table (owner decision of 19/12/2026): a player of the team that conceded it disputes it once;
 * only the player who scored it decides, keeping it («keep») or undoing it with an ordinary undo. Both are kept.
 */
export interface Dispute {id: string; goal: string; by: string; kind: 'dispute' | 'keep'}
export type DisputeStatus = 'open' | 'kept' | 'annulled';
export interface Board {a: number; b: number; seq: number; locked: boolean; goals: Goal[]; disputes: Dispute[]}

export const MAX_GOALS = 99;
export const emptyBoard = (): Board => ({a: 0, b: 0, seq: 0, locked: false, goals: [], disputes: []});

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

/** Rebuilds a board from its goals and disputes, checking every step: a board received from another phone is never trusted as is. */
export function replay(goals: unknown, locked: unknown, disputes: unknown = [], teamOf?: (playerId: string) => Team | undefined): Board | null {
  if (!Array.isArray(goals) || goals.length > 2000 || typeof locked !== 'boolean') return null;
  if (!Array.isArray(disputes) || disputes.length > 400) return null;
  let board = emptyBoard();
  for (const g of goals) {
    if (!isGoal(g)) return null;
    const next = applyGoal(board, g);
    if (!next || next === board) return null;
    board = next;
  }
  for (const d of disputes) {
    const next = applyDispute(board, d, teamOf, {replaying: true});
    if (!next || next === board) return null;
    board = next;
  }
  return {...board, locked};
}

const undone = (board: Board, goalId: string) => board.goals.some(g => g.undo === goalId);

/**
 * The board after a dispute or a decision; the same board for one already recorded; null when refused. A dispute comes
 * from a player of the team that conceded the goal (when the roster's teams are known) and never from its scorer.
 */
export function applyDispute(board: Board, d: unknown, teamOf?: (playerId: string) => Team | undefined,
  {replaying = false}: {replaying?: boolean} = {}): Board | null {
  if (!isDispute(d)) return null;
  if (board.disputes.some(x => x.id === d.id)) return board;
  if (board.locked && !replaying) return null;
  const goal = board.goals.find(g => g.id === d.goal);
  if (!goal || goal.undo || goal.delta !== 1) return null;
  const opened = board.disputes.find(x => x.goal === d.goal && x.kind === 'dispute');
  if (d.kind === 'dispute') {
    if (opened || d.by === goal.by || (!replaying && undone(board, goal.id))) return null;
    const team = teamOf?.(d.by);
    if (teamOf && (!team || team === goal.team)) return null;
  } else {
    if (!opened || d.by !== goal.by || board.disputes.some(x => x.goal === d.goal && x.kind === 'keep')) return null;
  }
  return {...board, disputes: [...board.disputes, d]};
}

export function disputeStatus(board: Board, goalId: string): DisputeStatus | null {
  if (!board.disputes.some(d => d.goal === goalId && d.kind === 'dispute')) return null;
  if (undone(board, goalId)) return 'annulled';
  return board.disputes.some(d => d.goal === goalId && d.kind === 'keep') ? 'kept' : 'open';
}

/** Goals still waiting for their scorer's decision. */
export const openDisputes = (board: Board): Goal[] =>
  board.goals.filter(g => disputeStatus(board, g.id) === 'open');

/** The most recent goal that this player may dispute: scored for the other team, not undone, never disputed. */
export function lastDisputable(board: Board, playerId: string, team: Team | undefined): Goal | null {
  for (let i = board.goals.length - 1; i >= 0; i--) {
    const g = board.goals[i]!;
    if (g.undo || g.delta !== 1 || g.by === playerId || (team && g.team === team)) continue;
    if (undone(board, g.id) || board.disputes.some(d => d.goal === g.id)) continue;
    return g;
  }
  return null;
}

export function isDispute(d: unknown): d is Dispute {
  const x = d as Dispute;
  return !!x && typeof x === 'object' && typeof x.id === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x.id) &&
    typeof x.goal === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(x.goal) && typeof x.by === 'string' &&
    /^[A-Za-z0-9_-]{1,128}$/.test(x.by) && (x.kind === 'dispute' || x.kind === 'keep');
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
