import {base64url} from 'jose';
import {identity, seal, unseal} from './envelope';

// The name filters radio discovery only. It never authenticates a device.
export async function radioName(match: string, player: string) {
  const bytes = new TextEncoder().encode(JSON.stringify(['balilla-v1', match, player]));
  return base64url.encode(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).slice(0, 24);
}

type Signal = (key: string, to: string | null, box: string | null) => Promise<{key: string | null; box: string | null}>;

// Each phone independently checks the radio handshake against the authenticated
// match slot. Never accept an endpoint based on proximity or its advertised name.
export async function verifyRadio(match: string, me: string, peer: string, proof: string,
  signal: Signal, active: () => boolean) {
  const {key, privateKey} = await identity();
  let to: string | null = null, box: string | null = null;
  for (let poll = 0; active() && poll < 12; poll++) {
    const remote = await signal(key, box ? to : null, box);
    if (!active()) return false;
    box = null;
    if (remote.key !== to) {
      to = remote.key;
      if (to) {
        box = await seal(to, {match, from: me, peer, kind: 'nearby'}, proof);
        continue; // post our proof before accepting theirs
      }
    } else if (to && remote.box) {
      const other = await unseal(privateKey, {match, from: peer, peer: me, kind: 'nearby'}, remote.box);
      return active() && other === proof;
    }
    await new Promise(resolve => setTimeout(resolve, 1100));
  }
  return false;
}
