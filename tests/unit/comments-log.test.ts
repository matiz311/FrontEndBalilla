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
