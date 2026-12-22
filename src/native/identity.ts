import {registerPlugin} from '@capacitor/core';
import {SecureStoragePlugin as storage} from 'capacitor-secure-storage-plugin';
import {api} from '../lib/api';
import {duringCritical} from '../lib/critical';
import {session} from '../lib/session';
import {rpId, usePasskey} from '../lib/webauthn';
import type {DeviceKey, Session} from '../lib/types';

type Creation = 'signup' | 'recover' | 'candidate';
type Signing = 'login' | 'match' | 'approve' | 'prove';
type Options = Record<string, unknown>;
type Result = {keyRef: string; proof: {id: string; user: string; challenge: string; purpose: string}};
const bridge = registerPlugin<{create(o: Options): Promise<Result>; sign(o: Options): Promise<Result>}>('BalillaIdentity');
const key = 'balilla.identity';
const invalid = () => new Error('Verifica del telefono non riuscita');
const handle = (accountId: string) => btoa(accountId).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

export async function remembered(): Promise<DeviceKey | null> {
  try {
    const d: DeviceKey = JSON.parse((await storage.get({key})).value);
    if (/^dk1_[a-f0-9]{64}$/.test(d.id) && /^[a-f0-9-]{36}$/.test(d.keyRef) && /^[\w-]{1,128}$/.test(d.user)) return d;
  } catch { /* No device enrolled. */ }
  return null;
}

export async function remember(device: DeviceKey) {
  const {keyRef, user, id} = device;
  await storage.set({key, value: JSON.stringify({keyRef, user, id})});
}

export async function enroll(o: Options, purpose: Creation) {
  const user = (o.user as {id?: string})?.id;
  if (!user || (o.rp as {id?: string})?.id !== rpId()) throw invalid();
  const {keyRef, proof} = await bridge.create({purpose, user, rp: rpId(), challenge: o.challenge});
  if (proof.user !== user || proof.challenge !== o.challenge || proof.purpose !== purpose) throw invalid();
  return {device: {keyRef, user, id: proof.id}, response: proof};
}

export async function sign(device: DeviceKey, purpose: Signing, o: Options) {
  const {user, keyRef, id} = device;
  if (o.rpId !== undefined && o.rpId !== rpId()) throw invalid();
  if (purpose === 'approve' || purpose === 'prove') {
    if (!Array.isArray(o.allowCredentials) || !o.allowCredentials.some(c => c.id === id)) throw invalid();
  }
  const {proof} = await bridge.sign({user, keyRef, purpose, challenge: o.challenge, rp: rpId()});
  if (proof.id !== id || proof.user !== user || proof.challenge !== o.challenge || proof.purpose !== purpose) throw invalid();
  return proof;
}

export function attach<T extends Session>(s: T, device: DeviceKey): T {
  if (handle(s.accountId) !== device.user) throw invalid();
  return {...s, device};
}

export async function login(device: DeviceKey) {
  const response = await sign(device, 'login', await api.loginOptions());
  return attach(await api.loginVerify(response), device);
}

export async function candidate(token: string) {
  const {device, response} = await enroll(await api.transferCandidateOptions(token), 'candidate');
  const r = await api.transferCandidateVerify(token, response);
  if (device.id !== 'dk1_' + r.candidateKeySha256) throw invalid();
  return {...r, device};
}

export async function prove(token: string, device: DeviceKey) {
  const response = await sign(device, 'prove', await api.transferProofOptions(token));
  const result = await api.transferProofVerify(token, response);
  if (result.status !== 'completed') throw invalid();
  return result;
}

// Both roles are local. The approval is still a fresh WebAuthn assertion by
// the existing owner and must cover exactly the new key created above.
export function activate(owner: Session) {
  return duringCritical('associazione telefono', async () => {
    const t = owner.sessionToken;
    const {transferToken: token} = await api.transferStart(t);
    try {
      const {device, candidateKeySha256} = await candidate(token);
      attach(owner, device);
      const o = await api.transferApproveOptions(t, token);
      if (o.candidateKeySha256 !== candidateKeySha256 || session.get() !== owner) throw invalid();
      const response = await usePasskey(o.publicKey);
      if (session.get() !== owner) throw invalid();
      await api.transferApproveVerify(t, token, candidateKeySha256, response);
      await prove(token, device);
      if (session.get() !== owner) throw invalid();
      await remember(device);
      // Approval is bound to the credential of the current session. Switch to
      // a session issued for the new key before allowing another transfer.
      const next = await login(device);
      if (session.get() !== owner) { await api.logout(next.sessionToken); throw invalid(); }
      session.set(next);
      await api.logout(t).catch(() => undefined);
    } catch (e) {
      await api.transferRevoke(t, token).catch(() => undefined);
      throw e;
    }
  });
}
