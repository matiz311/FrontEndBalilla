import {afterEach, describe, expect, it, vi} from 'vitest';
import {trim, type PlayerComment} from '../../src/lib/comments-log';

const c = (i: number, sent: boolean): PlayerComment => ({matchId: `m${i}`, playerId: `p${i}`, alias: 'x', text: 't', sent, at: i});

describe('comments kept on the phone', () => {
  it('over the cap drops comments already sent before any that exists only here', () => {
    const list = [c(1, false), c(2, true), c(3, false), c(4, true), c(5, false)];
    expect(trim(list, 3).map(x => x.matchId)).toEqual(['m1', 'm3', 'm5']);
  });
  it('drops the oldest unsent ones only when nothing sent is left', () => {
    const list = [c(1, false), c(2, true), c(3, false), c(4, false)];
    expect(trim(list, 2).map(x => x.matchId)).toEqual(['m3', 'm4']);
  });
  it('leaves a list under the cap untouched', () => {
    const list = [c(1, false), c(2, true)];
    expect(trim(list, 5)).toBe(list);
  });
});

describe('storage refused', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
  it('reports the failure instead of losing the comments silently', async () => {
    vi.stubEnv('VITE_NATIVE', '1');
    vi.stubGlobal('localStorage', {getItem: () => '[]', setItem: () => { throw new DOMException('full', 'QuotaExceededError'); }});
    vi.resetModules();
    const log = await import('../../src/lib/comments-log');
    expect(log.recordComments('m1', [{playerId: 'p1', alias: 'x', text: 'Bella giocata', sent: false}])).toBe(false);
    expect(log.commentsUnsaved('m1')).toBe(true);
  });
});

describe('damaged or unconfirmed data', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules(); });
  const native = async (stored: string | null) => {
    let saved = stored;
    vi.stubEnv('VITE_NATIVE', '1');
    vi.stubGlobal('localStorage', {getItem: () => saved, setItem: (_k: string, v: string) => { saved = v; }});
    vi.resetModules();
    return {log: await import('../../src/lib/comments-log'), saved: () => saved};
  };
  it.each(['{}', 'null', '42', '[1, {"x": 1}]', 'not json'])('a stored value like %s never stops recording', async stored => {
    const {log} = await native(stored);
    expect(log.readComments()).toEqual([]);
    expect(log.recordComments('m1', [{playerId: 'p1', alias: 'x', text: 'Bella giocata', sent: false}])).toBe(true);
  });
  it('marks a comment sent only when told the signature went through', async () => {
    const {log} = await native('[]');
    log.recordComments('m1', [{playerId: 'p1', alias: 'x', text: 'Uno', sent: false}, {playerId: 'p2', alias: 'y', text: 'Due', sent: false}]);
    expect(log.readComments().every(c => !c.sent)).toBe(true);
    log.markSent('m1', 'p2');
    expect(log.readComments().map(c => [c.playerId, c.sent])).toEqual([['p1', false], ['p2', true]]);
  });
});
