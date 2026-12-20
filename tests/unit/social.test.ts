import {afterEach, expect, it, vi} from 'vitest';
import {session} from '../../src/lib/session';
import {api, ApiError} from '../../src/lib/api';
import {social, syncSocial, comparisons, loadCard, cleanWebP} from '../../src/lib/social';
import type {CardReply, HistoryItem} from '../../src/lib/types';

const me = {accountId: 'user', sessionToken: 'session.local', expiresAt: Date.now() + 100000};
afterEach(() => {
  session.set(null);
  vi.restoreAllMocks();
});

it('shares a pending read, reuses the list and drops it on logout', async () => {
  session.set(me);
  const fn = vi
    .spyOn(api, 'socialSync')
    .mockResolvedValue({
      revision: '1',
      data: {contacts: [{alias: 'Ada', relation: 'friend', ratingMilli: 1010000}], invites: []},
    });
  await Promise.all([syncSocial(), syncSocial()]);
  await syncSocial();
  expect(fn).toHaveBeenCalledTimes(1);
  fn.mockResolvedValue({revision: '1', data: null});
  await syncSocial(true);
  expect(fn).toHaveBeenLastCalledWith(me.sessionToken, '1');
  expect(social.get().contacts[0]?.alias).toBe('Ada');
  session.set(null);
  expect(social.get().contacts).toEqual([]);
});

it('reauthorizes cached pictures and removes them on loss of access', async () => {
  session.set(me);
  const data: CardReply = {
    alias: 'Ada',
    visibility: 'friends',
    revision: 'a',
    ratingMilli: 1000000,
    totals: {played: 0, wins: 0, peakMilli: 1000000},
    card: {nickname: '', role: 'any', bio: '', avatar: 'initial', photo: 'thumb', cover: ''},
  };
  const read = vi
    .spyOn(api, 'socialCard')
    .mockResolvedValueOnce(data)
    .mockResolvedValueOnce({...data, card: null})
    .mockRejectedValueOnce(new ApiError(404, 'profile_not_found'))
    .mockResolvedValueOnce(data);
  await loadCard('Ada');
  expect((await loadCard('Ada')).card.photo).toBe('thumb');
  expect(read).toHaveBeenLastCalledWith(me.sessionToken, 'Ada', 'a');
  await expect(loadCard('Ada')).rejects.toMatchObject({status: 404});
  await loadCard('Ada');
  expect(read).toHaveBeenLastCalledWith(me.sessionToken, 'Ada', undefined);
});

it('counts team wins and opponents separately and skips voids', () => {
  const game: HistoryItem = {
    eventSeq: 1,
    matchId: 'm',
    decidedAt: 1,
    team: 'B',
    score: [6, 10],
    voided: false,
    beforeMilli: 0,
    afterMilli: 0,
    deltaMilli: 0,
    participants: [
      {alias: 'Me', team: 'B', slot: 0},
      {alias: 'Ada', team: 'B', slot: 1},
      {alias: 'Bob', team: 'A', slot: 0},
    ],
  };
  const v = comparisons([game, {...game, voided: true}, {...game, score: [10, 4]}], 'Me');
  expect(v.partner).toEqual(['Ada', 1]);
  expect(v.vs.get('Bob')).toEqual({played: 2, wins: 1});
  expect(v.rival).toEqual({alias: 'Bob', losses: 1});
});
it('strips ancillary chunks from canvas webp output', () => {
  const chunk = (s: string) => s + '\x02\0\0\0ab';
  const simple = atob(cleanWebP(btoa('RIFF0000WEBP' + chunk('ICCP') + chunk('VP8 '))));
  expect(simple.slice(8)).toBe('WEBP' + chunk('VP8 '));
  expect(simple.charCodeAt(4)).toBe(simple.length - 8);
});
