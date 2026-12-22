import {beforeEach, expect, it, vi} from 'vitest';
import {session} from '../../src/lib/session';
import {activate, attach, sign} from '../../src/native/identity';
import {api} from '../../src/lib/api';

const mocks = vi.hoisted(() => ({sign: vi.fn(), create: vi.fn(), usePasskey: vi.fn(), set: vi.fn()}));
vi.mock('@capacitor/core', () => ({registerPlugin: () => mocks}));
vi.mock('capacitor-secure-storage-plugin', () => ({SecureStoragePlugin: mocks}));
vi.mock('../../src/lib/webauthn', () => ({rpId: () => 'localhost', usePasskey: mocks.usePasskey}));

const device = {id: 'dk1_' + 'a'.repeat(64), keyRef: 'a'.repeat(36), user: btoa('abc')};
const owner = {accountId: 'abc', sessionToken: 'old', expiresAt: 123};
beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  session.set(owner);
  const proof = ({user, challenge, purpose}: Record<string, string>) =>
    Promise.resolve({keyRef: device.keyRef, proof: {id: device.id, user, challenge, purpose}});
  mocks.sign.mockImplementation(proof);
  mocks.create.mockImplementation(proof);
});

it('binds signatures to the account, RP, operation and allowed key', async () => {
  expect(() => attach({...owner, accountId: 'other'}, device)).toThrow();
  await expect(sign(device, 'prove', {allowCredentials: [{id: 'other'}]})).rejects.toThrow();
  await expect(sign(device, 'login', {rpId: 'elsewhere'})).rejects.toThrow();
  expect(mocks.sign).not.toHaveBeenCalled();
  expect(await sign(device, 'match', {challenge: 'once'})).toMatchObject({purpose: 'match', challenge: 'once'});
  expect(mocks.usePasskey).not.toHaveBeenCalled();
});

function transfer(digest: string) {
  vi.spyOn(api, 'transferStart').mockResolvedValue({transferToken: 't', expiresAt: 100});
  vi.spyOn(api, 'transferCandidateOptions').mockResolvedValue({challenge: 'new', user: {id: device.user}, rp: {id: 'localhost'}});
  vi.spyOn(api, 'transferCandidateVerify').mockResolvedValue({candidateKeySha256: device.id.slice(4), status: 'awaiting_approval'});
  vi.spyOn(api, 'transferApproveOptions').mockResolvedValue({candidateKeySha256: digest, publicKey: {}});
  vi.spyOn(api, 'transferApproveVerify').mockResolvedValue({status: 'awaiting_proof'});
  vi.spyOn(api, 'transferProofOptions').mockResolvedValue({challenge: 'check', allowCredentials: [{id: device.id}]});
  vi.spyOn(api, 'transferProofVerify').mockResolvedValue({status: 'completed'});
  vi.spyOn(api, 'transferRevoke').mockResolvedValue({status: 'revoked'});
  vi.spyOn(api, 'loginOptions').mockResolvedValue({challenge: 'login'});
  vi.spyOn(api, 'loginVerify').mockResolvedValue({...owner, sessionToken: 'new'});
  vi.spyOn(api, 'logout').mockResolvedValue({status: 'ok'});
}

it('rejects a replaced candidate before prompting or switching accounts', async () => {
  transfer('b'.repeat(64));
  await expect(activate(owner)).rejects.toThrow();
  expect(api.transferRevoke).toHaveBeenCalledWith('old', 't');
  expect(mocks.usePasskey).not.toHaveBeenCalled();
  expect(session.get()).toBe(owner);
});

it('upgrades with one passkey approval and switches to the device credential', async () => {
  transfer(device.id.slice(4));
  await activate(owner);
  expect(mocks.usePasskey).toHaveBeenCalledTimes(1);
  expect(mocks.sign.mock.calls.map(([o]) => o.purpose)).toEqual(['prove', 'login']);
  expect(session.get()).toEqual({...owner, sessionToken: 'new', device});
  expect(api.logout).toHaveBeenCalledWith('old');
});
