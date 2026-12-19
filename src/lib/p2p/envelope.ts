import {base64url, compactDecrypt, CompactEncrypt} from 'jose';

const curve = {name: 'ECDH', namedCurve: 'P-256'};
const alg = 'ECDH-ES', enc = 'A256GCM';
type Context = {match: string; from: string; peer: string; kind: 'offer' | 'answer' | 'nearby' | 'ble'};

// Per attempt and per pair. Authentication of the public keys relies on the session API.
export async function identity() {
  const keys = await crypto.subtle.generateKey(curve, false, ['deriveBits']);
  const key = base64url.encode(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey)));
  return {key, privateKey: keys.privateKey};
}

export async function seal(to: string, context: Context, data: string) {
  const recipient = await crypto.subtle.importKey('raw', new Uint8Array(base64url.decode(to)), curve, false, []);
  const payload = context.kind === 'ble' ? {channel: data} : context.kind === 'nearby' ? {proof: data} : {sdp: data};
  const bytes = new TextEncoder().encode(JSON.stringify({...context, ...payload}));
  return new CompactEncrypt(bytes).setProtectedHeader({alg, enc}).encrypt(recipient);
}

export async function unseal(privateKey: CryptoKey, expected: Context, box: string): Promise<string> {
  const {plaintext} = await compactDecrypt(box, privateKey, {
    keyManagementAlgorithms: [alg], contentEncryptionAlgorithms: [enc],
  });
  const value = JSON.parse(new TextDecoder().decode(plaintext));
  if (Object.entries(expected).some(([k, v]) => value[k] !== v)) throw new Error('invalid_description');
  if (expected.kind === 'ble') {
    if (typeof value.channel !== 'string' || value.channel.length > 512) throw new Error('invalid_channel');
    return value.channel;
  }
  if (expected.kind === 'nearby') {
    if (typeof value.proof !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(value.proof)) throw new Error('invalid_proof');
    return value.proof;
  }
  if (typeof value.sdp !== 'string' || value.sdp.match(/^m=/gm)?.length !== 1 ||
      !/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel\r?$/m.test(value.sdp)) {
    throw new Error('invalid_description');
  }
  return value.sdp;
}
