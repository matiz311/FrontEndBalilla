import type {Format, LiveScore, MatchDetail, MatchStatus, Team} from './types';

// Shared scoreboard and automatic sync of the match view (BackendBalilla ADR 0022, API.md «Segnapunti condiviso»).
// Every phone reads the match detail on its own: one read at a time, only while the view is visible and online,
// every 3 s in a single and 5 s in a double (at most 40 and 48 reads per minute per table). Errors slow the reads down.

/** States in which another player can change the match: the view keeps reading it. */
const LIVE_STATES = new Set<MatchStatus>(['invited', 'paired', 'pending']);
export const shouldSync = (m: Pick<MatchDetail, 'status'> | null | undefined) => !!m && LIVE_STATES.has(m.status);

export const BASE_INTERVAL_MS: Record<Format, number> = {'1v1': 3000, '2v2': 5000};
export const MAX_INTERVAL_MS = 30_000;

/** Delay before the next read: the base of the format, doubled at each consecutive failure up to 30 s. */
export function syncInterval(format: Format, failures: number): number {
  return Math.min(BASE_INTERVAL_MS[format] * 2 ** Math.min(Math.max(failures, 0), 4), MAX_INTERVAL_MS);
}

/**
 * Decides whether a read may replace what the screen shows. A read is stale when a score change answered after the
 * read started (`generation` moved on): it may predate that change, also with the same revision before a signature.
 * A scoreboard never goes back to an older revision while the match stays pending.
 */
export function acceptRead(current: MatchDetail | null, next: MatchDetail, readGeneration: number, generation: number): boolean {
  if (readGeneration !== generation) return false;
  if (current && current.matchId === next.matchId && current.live && next.live && next.status === current.status &&
      next.live.revision < current.live.revision) return false;
  return true;
}

/** The scoreboard as an [A, B] pair, the order of the declaration. */
export const liveScore = (live: LiveScore): [number, number] => [live.a, live.b];

export const otherTeam = (team: Team): Team => team === 'A' ? 'B' : 'A';

export interface Tap {team: Team; delta: 1 | -1; ownGoal: boolean}

/** The scoreboard expected after a tap; null when the tap would leave 0..99. */
export function afterTap(live: LiveScore, tap: Pick<Tap, 'team' | 'delta'>): LiveScore | null {
  const key = tap.team === 'A' ? 'a' : 'b';
  const value = live[key] + tap.delta;
  if (value < 0 || value > 99) return null;
  return {...live, [key]: value, revision: live.revision + 1};
}

/**
 * After a lost answer the re-read tells whether the tap was applied: exactly one revision later with the expected
 * total for that team. Another player's identical tap would look the same; the screen says so and never retries.
 */
export function tapLanded(before: LiveScore, tap: Pick<Tap, 'team' | 'delta'>, fresh: LiveScore | undefined): boolean {
  const expected = afterTap(before, tap);
  return !!expected && !!fresh && fresh.revision === expected.revision && fresh.a === expected.a && fresh.b === expected.b;
}

// This phone's own taps, in memory only (like the declaration drafts): the undo stack and the own goals, which are
// private and go into this player's declaration. Never sent as such and never persisted in the browser.
const taps = new Map<string, Tap[]>();

export const myTaps = {
  list: (matchId: string): readonly Tap[] => taps.get(matchId) ?? [],
  push(matchId: string, tap: Tap) { taps.set(matchId, [...(taps.get(matchId) ?? []), tap]); },
  /** Removes the last tap after its inverse has been applied. */
  pop(matchId: string) { const list = taps.get(matchId); if (list?.length) taps.set(matchId, list.slice(0, -1)); },
  ownGoals: (matchId: string) => (taps.get(matchId) ?? []).filter(t => t.ownGoal).length,
  clear: (matchId: string) => { taps.delete(matchId); },
  clearAll: () => { taps.clear(); },
};
