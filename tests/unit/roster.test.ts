import {describe, expect, it} from 'vitest';
import {freeSeats, isAuthor, opponents, validScore} from '../../src/lib/roster';
import type {Participant} from '../../src/lib/types';

const p = (playerId: string, team: 'A' | 'B', slot: number): Participant => ({playerId, alias: playerId, team, slot});

describe('roster', () => {
  it('derives free seats from the roster', () => {
    expect(freeSeats('1v1', [p('a', 'A', 0)])).toEqual([{team: 'B', slot: 0}]);
    expect(freeSeats('2v2', [p('a', 'A', 0), p('c', 'B', 1)])).toEqual([{team: 'A', slot: 1}, {team: 'B', slot: 0}]);
    expect(freeSeats('1v1', [p('a', 'A', 0), p('b', 'B', 0)])).toEqual([]);
  });

  it('lists opponents for both teams and recognizes the author', () => {
    const roster = [p('a', 'A', 0), p('b', 'A', 1), p('c', 'B', 0), p('d', 'B', 1)];
    expect(opponents(roster, 'A').map(x => x.playerId)).toEqual(['c', 'd']);
    expect(opponents(roster, 'B').map(x => x.playerId)).toEqual(['a', 'b']);
    expect(isAuthor(roster, 'a')).toBe(true);
    expect(isAuthor(roster, 'c')).toBe(false);
  });

  it('validates scores like the backend: distinct integers between 0 and 99', () => {
    expect(validScore(10, 7)).toBe(true);
    expect(validScore(0, 99)).toBe(true);
    expect(validScore(5, 5)).toBe(false);
    expect(validScore(100, 3)).toBe(false);
    expect(validScore(1.5, 3)).toBe(false);
    expect(validScore(-1, 3)).toBe(false);
  });
});
