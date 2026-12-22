import {afterEach, expect, it, vi} from 'vitest';
import {nextRead, needsRenewal} from '../../src/lib/match-traffic';
import {latest, myProfile, myHistory, myMatches, invalidateMatches, otherCreator} from '../../src/lib/views';
import {api} from '../../src/lib/api';
import {session} from '../../src/lib/session';

const minute = 60_000;
const now = 100 * minute;
const m = {status: 'pending', expiresAt: now + 30 * minute, submittedByMe: false} as const;

afterEach(() => {
  session.set(null);
  vi.restoreAllMocks();
});

it('stays quiet until the deadline and does not generate a call per minute or per goal', () => {
  for (let t = now; t < now + 25 * minute; t += 10_000) {
    expect(nextRead(m, true, 0, t)! + t).toBe(m.expiresAt + 1000);
    expect(needsRenewal(m, t, 0, false)).toBe(false);
  }
  expect(nextRead({...m, status: 'confirmed'}, true, 0, now)).toBeNull();
});

it('uses a bounded fallback when disconnected, waiting for signatures, or retrying', () => {
  expect(nextRead(m, false, 0, now)).toBe(15_000);
  expect(nextRead({...m, submittedByMe: true}, true, 0, now)).toBe(15_000);
  expect(nextRead(m, true, 1, now)).toBe(30_000);
  expect(nextRead(m, true, 9, now)).toBe(minute);
  expect(nextRead(m, true, 0, m.expiresAt)).toBe(30_000);
  const invited = {...m, status: 'invited'} as const;
  expect(nextRead(invited, false, 0, now, true)).toBe(30 * minute + 1000);
  expect(nextRead(invited, false, 0, now)).toBe(5000);
});

it('allows renewal only for unsigned active play near expiry, throttling retries', () => {
  const t = m.expiresAt - 3 * minute;
  expect(needsRenewal(m, t, 0, false)).toBe(true);
  expect(needsRenewal(m, t + 200, t, false)).toBe(false);
  expect(needsRenewal(m, t, 0, true)).toBe(false);
  expect(needsRenewal(m, m.expiresAt, 0, false)).toBe(false);
  expect(needsRenewal({...m, submittedByMe: true}, t, 0, false)).toBe(false);
});

it('shares in-flight reads only within one session and releases failed results', async () => {
  const view = latest<number>(5000);
  const read = vi.fn(async () => 1);
  const first = view.read('one', read, now);
  expect(view.read('one', read, now + 1)).toBe(first);
  expect(view.read('one', read, now + 5000)).not.toBe(first);
  expect(view.peek('two', now)).toBeUndefined();
  await expect(view.read('two', async () => { throw Error('offline'); }, now)).rejects.toThrow();
  expect(view.peek('two', now)).toBeUndefined();
  await view.read('two', read, now);
  expect(read).toHaveBeenCalledTimes(3);
});

it('invalidates results after a match and forgets the profile at logout', async () => {
  const profile = vi.spyOn(api, 'profile').mockResolvedValue({alias: 'Blue', playerId: 'p', profile: null});
  const games = vi.spyOn(api, 'myMatches').mockResolvedValue({items: [], nextCursor: null});
  const history = vi.spyOn(api, 'myHistory').mockResolvedValue({items: [], nextCursor: null});
  session.set({accountId: 'p', sessionToken: 'one', expiresAt: Date.now() + minute});
  const home = () => Promise.all([myProfile('one'), myMatches('one'), myHistory('one')]);
  await home(); await home();
  expect(await otherCreator('Red')).toBe(true);
  expect(await otherCreator('Blue')).toBe(false);
  invalidateMatches(true);
  await home();
  expect(profile).toHaveBeenCalledTimes(1);
  expect(games).toHaveBeenCalledTimes(2);
  expect(history).toHaveBeenCalledTimes(2);
  session.set(null);
  expect(await otherCreator('Red')).toBe(false);
  await myProfile('one');
  expect(profile).toHaveBeenCalledTimes(2);
});
