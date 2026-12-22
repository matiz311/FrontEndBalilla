import {describe, expect, it} from 'vitest';
import {applyDispute, applyGoal, disputeStatus, emptyBoard, lastDisputable, openDisputes, replay, undoOf, type Board, type Goal} from '../../src/lib/p2p/board';
import type {Link} from '../../src/lib/p2p/link';
import {LiveSession} from '../../src/lib/p2p/session';
import type {Team} from '../../src/lib/types';

const teams: Record<string, Team> = {p1: 'A', p2: 'B', p3: 'A', p4: 'B'};
const teamOf = (id: string) => teams[id];
const goal = (o: Partial<Goal> = {}): Goal => ({id: 'goal00001', team: 'A', delta: 1, by: 'p1', ownGoal: false, ...o});
const scored = (): Board => applyGoal(emptyBoard(), goal())!;

describe('disputed goals on the board', () => {
  it('lets only the team that conceded dispute, once, and never the scorer', () => {
    const b = scored();
    expect(applyDispute(b, {id: 'disp00001', goal: 'goal00001', by: 'p1', kind: 'dispute'}, teamOf)).toBeNull();   // scorer
    expect(applyDispute(b, {id: 'disp00001', goal: 'goal00001', by: 'p3', kind: 'dispute'}, teamOf)).toBeNull();   // teammate
    const d = applyDispute(b, {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)!;
    expect(disputeStatus(d, 'goal00001')).toBe('open');
    expect(openDisputes(d).map(g => g.id)).toEqual(['goal00001']);
    expect(applyDispute(d, {id: 'disp00002', goal: 'goal00001', by: 'p4', kind: 'dispute'}, teamOf)).toBeNull();   // only once
    expect(applyDispute(d, {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)).toBe(d);      // repeated
  });

  it('leaves the decision to the scorer: keep or undo', () => {
    const d = applyDispute(scored(), {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)!;
    expect(applyDispute(d, {id: 'keep00001', goal: 'goal00001', by: 'p2', kind: 'keep'}, teamOf)).toBeNull();
    const kept = applyDispute(d, {id: 'keep00001', goal: 'goal00001', by: 'p1', kind: 'keep'}, teamOf)!;
    expect(disputeStatus(kept, 'goal00001')).toBe('kept');
    expect(kept.a).toBe(1);
    const cancelled = applyGoal(d, undoOf(goal(), 'undo00001'))!;
    expect(disputeStatus(cancelled, 'goal00001')).toBe('annulled');
    expect(cancelled.a).toBe(0);
  });

  it('replays disputes after goals, and refuses a dispute on a locked board', () => {
    const d = applyDispute(scored(), {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)!;
    const undone = applyGoal(d, undoOf(goal(), 'undo00001'))!;
    expect(replay(undone.goals, true, undone.disputes, teamOf)).toMatchObject({a: 0, locked: true});
    expect(replay(undone.goals, false, [{id: 'bad'}])).toBeNull();
    expect(applyDispute({...scored(), locked: true}, {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)).toBeNull();
  });

  it('finds the last goal a player may dispute', () => {
    const b = applyGoal(scored(), goal({id: 'goal00002', team: 'B', by: 'p2'}))!;
    expect(lastDisputable(b, 'p2', 'B')?.id).toBe('goal00001');
    expect(lastDisputable(b, 'p1', 'A')?.id).toBe('goal00002');
  });
});

function pipe(): [Link, Link] {
  const make = (): Link & {peer?: Link & {deliver(m: unknown): void}; deliver(m: unknown): void; isOpen: boolean} => ({
    isOpen: true,
    get open() { return this.isOpen; },
    send(m: unknown) { if (!this.isOpen) return false; const p = this.peer!; const copy = JSON.parse(JSON.stringify(m)); queueMicrotask(() => p.deliver(copy)); return true; },
    deliver(m: unknown) { if (this.isOpen) this.onMessage?.(m); },
    close() { if (!this.isOpen) return; this.isOpen = false; this.onClose?.(); this.peer!.close(); },
  });
  const a = make(), b = make();
  a.peer = b as never; b.peer = a as never;
  return [a, b];
}
const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(r => setTimeout(r, 0)); };

describe('disputes between the phones', () => {
  it('a guest disputes the author goal, the author decides, every phone sees it', async () => {
    const roster = Object.entries(teams).slice(0, 2).map(([playerId, team]) => ({playerId, team}));
    const hub = new LiveSession('m1', 'p1', 'hub'); hub.setRoster(roster);
    const guest = new LiveSession('m1', 'p2', 'guest'); guest.setRoster(roster);
    const [h, g] = pipe(); hub.addGuest(h); guest.setHub(g);
    await settle();
    hub.tap('A', 1, false);
    await settle();
    expect(guest.dispute()).toBe(true);
    await settle();
    const id = hub.board.goals[0]!.id;
    expect(disputeStatus(hub.board, id)).toBe('open');
    expect(disputeStatus(guest.board, id)).toBe('open');
    expect(guest.keep(id)).toBe(false);                    // not the scorer
    expect(hub.cancelDisputed(id)).toBe(true);
    await settle();
    expect([hub.board.a, guest.board.a]).toEqual([0, 0]);
    expect(disputeStatus(guest.board, id)).toBe('annulled');
  });
});

describe('record of disputes, per match and per player', async () => {
  const {recordMatch, matchLog, playerSummary, readLog} = await import('../../src/lib/p2p/dispute-log');
  it('keeps one entry per disputed goal and follows its outcome', () => {
    const alias = (id: string) => `alias-${id}`;
    const d = applyDispute(scored(), {id: 'disp00001', goal: 'goal00001', by: 'p2', kind: 'dispute'}, teamOf)!;
    recordMatch('m9', d, alias, 1000);
    expect(matchLog('m9')).toMatchObject([{scorer: 'alias-p1', disputer: 'alias-p2', status: 'open', at: 1000}]);
    const kept = applyDispute(d, {id: 'keep00001', goal: 'goal00001', by: 'p1', kind: 'keep'}, teamOf)!;
    recordMatch('m9', kept, alias, 2000);
    expect(matchLog('m9')).toMatchObject([{status: 'kept', at: 1000}]);
    expect(readLog().filter(r => r.matchId === 'm9')).toHaveLength(1);
    expect(playerSummary('p1')).toMatchObject({received: 1, kept: 1, annulled: 0});
    expect(playerSummary('p2')).toMatchObject({raised: 1, received: 0});
  });
});
