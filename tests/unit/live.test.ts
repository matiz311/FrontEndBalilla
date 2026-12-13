import {describe, expect, it} from 'vitest';
import {acceptRead, afterTap, myTaps, shouldSync, syncInterval, tapLanded} from '../../src/lib/live';
import type {MatchDetail} from '../../src/lib/types';

const match = (over: Partial<MatchDetail> = {}): MatchDetail => ({
  matchId: 'm1', format: '1v1', status: 'pending', createdAt: 0, expiresAt: 10, team: 'A', score: null, submittedByMe: false,
  participants: [], live: {a: 1, b: 0, revision: 1, locked: false}, ...over,
});

describe('shared scoreboard sync (ADR 0022)', () => {
  it('reads every 3 s in a single and 5 s in a double, slowing down to 30 s on failures', () => {
    expect(syncInterval('1v1', 0)).toBe(3000);
    expect(syncInterval('2v2', 0)).toBe(5000);
    expect(syncInterval('1v1', 1)).toBe(6000);
    expect(syncInterval('2v2', 9)).toBe(30_000);
  });

  it('keeps syncing only while another player can change the match', () => {
    for (const status of ['invited', 'paired', 'pending'] as const) expect(shouldSync({status})).toBe(true);
    for (const status of ['confirmed', 'contested', 'expired', 'cancelled', 'voided'] as const) expect(shouldSync({status})).toBe(false);
    expect(shouldSync(null)).toBe(false);
  });

  it('discards reads overtaken by a score change or older than the scoreboard shown', () => {
    const shown = match({live: {a: 2, b: 0, revision: 2, locked: false}});
    expect(acceptRead(shown, match(), 0, 1)).toBe(false);                     // started before the change answered
    expect(acceptRead(shown, match(), 1, 1)).toBe(false);                     // revision 1 after revision 2
    expect(acceptRead(shown, match({live: {a: 2, b: 1, revision: 3, locked: false}}), 1, 1)).toBe(true);
    expect(acceptRead(shown, match({status: 'confirmed', live: undefined, score: [2, 1]}), 1, 1)).toBe(true);
    expect(acceptRead(null, match(), 0, 0)).toBe(true);
  });

  it('computes taps within 0..99 and recognises a tap applied behind a lost answer', () => {
    const live = {a: 0, b: 99, revision: 4, locked: false};
    expect(afterTap(live, {team: 'A', delta: -1})).toBeNull();
    expect(afterTap(live, {team: 'B', delta: 1})).toBeNull();
    expect(afterTap(live, {team: 'A', delta: 1})).toEqual({a: 1, b: 99, revision: 5, locked: false});
    expect(tapLanded(live, {team: 'A', delta: 1}, {a: 1, b: 99, revision: 5, locked: false})).toBe(true);
    expect(tapLanded(live, {team: 'A', delta: 1}, {a: 0, b: 98, revision: 5, locked: false})).toBe(false);
    expect(tapLanded(live, {team: 'A', delta: 1}, {a: 2, b: 99, revision: 6, locked: false})).toBe(false);
    expect(tapLanded(live, {team: 'A', delta: 1}, undefined)).toBe(false);
  });

  it('counts this phone’s own goals and undoes the last tap', () => {
    myTaps.push('m1', {team: 'A', delta: 1, ownGoal: false});
    myTaps.push('m1', {team: 'B', delta: 1, ownGoal: true});
    expect(myTaps.ownGoals('m1')).toBe(1);
    myTaps.pop('m1');
    expect(myTaps.ownGoals('m1')).toBe(0);
    expect(myTaps.list('m1')).toHaveLength(1);
    myTaps.clearAll();
    expect(myTaps.list('m1')).toHaveLength(0);
  });
});
