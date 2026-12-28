import {expect, it} from 'vitest';
import contract from '../../contract/v1.json';
import {createApi} from '../../src/lib/api';
// @ts-expect-error plain ESM module shared with the development server
import {createMockBackend} from '../../mock/core.mjs';

function setup() {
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
  return {api, proof, register};
}

it('rings for an invitation and tells the sender when it is declined', async () => {
  const {api, register} = setup();
  const {sessionToken: a} = await register('PlayerA'), {sessionToken: b} = await register('PlayerB');
  const bellA = (await api.notifyCreate(a)).token, bellB = (await api.notifyCreate(b)).token;
  await api.socialContact(a, 'PlayerB', 'request'); await api.socialContact(b, 'PlayerA', 'accept');
  const {matchId} = await api.createMatch(a, '1v1', 'testMatchRequest0002');
  const {id} = await api.socialInvite(a, 'PlayerB', matchId, 'B', 0);
  expect((await api.notifyPending(bellB)).invites).toMatchObject([{id, matchId, format: '1v1', alias: 'PlayerA'}]);
  await api.socialAnswer(b, id, 'decline');
  expect((await api.notifyPending(bellB)).invites).toEqual([]);
  expect((await api.notifyPending(bellA)).declined).toMatchObject([{id, matchId, alias: 'PlayerB'}]);
  expect((await api.socialSync(a)).data).toMatchObject({invites: [], declined: [{id, matchId, alias: 'PlayerB', team: 'B', slot: 0}]});
  await expect(api.socialAnswer(b, id, 'join')).rejects.toMatchObject({status: 404});
  await api.socialInvite(a, 'PlayerB', matchId, 'B', 0);
  expect((await api.socialSync(a)).data!.declined).toEqual([]);
});

it('keeps the initial match duration through seating and signing, and moves alerts from tables to items', async () => {
  const {api, proof, register} = setup();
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
