import type {Team} from '../types';
import {disputeStatus, type Board, type DisputeStatus} from './board';

// Record of the goals disputed at the table, per match and per player (owner decision of 19/12/2026). It stays on this
// device: the app keeps it across restarts, the PWA only in memory, as for every other local datum. Keeping it on the
// server, so that it follows the player, needs a contract change: see docs/adr/0007-gol-contestati.md.

export interface DisputeRecord {
  matchId: string; goalId: string; team: Team;
  scorerId: string; scorer: string; disputerId: string; disputer: string;
  status: DisputeStatus; at: number;
}

const KEY = 'balilla.disputes';
const MAX = 300;
const persistent = import.meta.env.VITE_NATIVE === '1';
let memory: DisputeRecord[] = [];

export function readLog(): DisputeRecord[] {
  if (!persistent) return [...memory];
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((r): r is DisputeRecord => !!r && typeof r === 'object' && typeof (r as DisputeRecord).matchId === 'string' && typeof (r as DisputeRecord).goalId === 'string') : [];
  } catch { return []; }
}
function writeLog(v: DisputeRecord[]) {
  const trimmed = v.slice(-MAX);
  if (!persistent) { memory = trimmed; return; }
  try { localStorage.setItem(KEY, JSON.stringify(trimmed)); } catch { /* storage unavailable */ }
}

/** Updates the record of one match from its board. */
export function recordMatch(matchId: string, board: Board, alias: (playerId: string) => string, now = Date.now()) {
  const opened = board.disputes.filter(d => d.kind === 'dispute');
  if (!opened.length) return;
  const log = readLog();
  let changed = false;
  for (const d of opened) {
    const goal = board.goals.find(g => g.id === d.goal);
    const status = goal && disputeStatus(board, goal.id);
    if (!goal || !status) continue;
    const i = log.findIndex(r => r.matchId === matchId && r.goalId === goal.id);
    const rec: DisputeRecord = {matchId, goalId: goal.id, team: goal.team, scorerId: goal.by, scorer: alias(goal.by),
      disputerId: d.by, disputer: alias(d.by), status, at: i >= 0 ? log[i]!.at : now};
    if (i < 0) { log.push(rec); changed = true; }
    else if (log[i]!.status !== status) { log[i] = rec; changed = true; }
  }
  if (changed) writeLog(log);
}

export interface PlayerSummary {raised: number; received: number; kept: number; annulled: number}

/** Totals for one player across the matches recorded on this device. */
export function playerSummary(playerId: string, log = readLog()): PlayerSummary {
  const s: PlayerSummary = {raised: 0, received: 0, kept: 0, annulled: 0};
  for (const r of log) {
    if (r.disputerId === playerId) s.raised++;
    if (r.scorerId === playerId) {
      s.received++;
      if (r.status === 'kept') s.kept++;
      if (r.status === 'annulled') s.annulled++;
    }
  }
  return s;
}

export const matchLog = (matchId: string, log = readLog()) => log.filter(r => r.matchId === matchId);
