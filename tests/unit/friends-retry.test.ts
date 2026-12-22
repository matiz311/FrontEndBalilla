import {expect, it} from 'vitest';
import contract from '../../contract/v1.json';
import {createApi} from '../../src/lib/api';
// @ts-expect-error plain ESM module shared with the development server
import {createMockBackend} from '../../mock/core.mjs';

it('keeps the initial match duration through seating and signing, and moves alerts from tables to items', async () => {
  const handle = createMockBackend({contract}) as (r: Request) => Promise<Response>;
  const api = createApi({base: 'https://test.invalid/v1', timeoutMs: 2000,
    fetch: (input, init) => handle(new Request(input, init))});
  const proof = (id: string, type: string, challenge: unknown) => ({
    id, response: {clientDataJSON: Buffer.from(JSON.stringify({type, challenge})).toString('base64url')},
  });
  async function register(alias: string) {
    const {challenge} = await api.signupOptions(alias);
    return api.signupVerify(proof(alias, 'webauthn.create', challenge));
  }
  const {sessionToken: a} = await register('PlayerA');
  const {sessionToken: b, accountId} = await register('PlayerB');
  const {token} = await api.notifyCreate(b);
  await api.socialContact(a, 'PlayerB', 'request');
  expect((await api.notifyPending(token)).requests).toHaveLength(1);
  await api.socialContact(b, 'PlayerA', 'accept');
  const create = (ttl = 600_000) => api.createMatch(a, '1v1', 'testMatchRequest0001', ttl);
  const {matchId} = await create();
  await api.socialSeat(a, 'PlayerB', matchId, 'B', 0);
  const match = await api.match(b, matchId);
  expect(match).toMatchObject({kind: 'friends', proposal: null});
  expect((await api.notifyPending(token)).tables).toMatchObject([{matchId, expiresAt: match.expiresAt}]);
  expect((await create()).matchId).toBe(matchId);
  await expect(create(3000)).rejects.toMatchObject({status: 409});
  const {challenge} = await api.submit(a, matchId, {score: [10, 8], praisedPlayer: accountId, praise: 'Good', ownGoals: 0});
  await api.confirm(a, matchId, challenge, proof('PlayerA', 'webauthn.get', challenge));
  expect(await api.notifyPending(token)).toMatchObject({tables: [], requests: [], items: [{matchId, score: [10, 8]}]});
  expect((await create()).matchId).toBe(matchId);
});
