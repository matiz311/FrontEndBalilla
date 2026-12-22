import {base64url, compactDecrypt, CompactEncrypt} from 'jose';

const secret = () => base64url.encode(crypto.getRandomValues(new Uint8Array(32)));

// Only inside a pair-specific JWE delivered through the authenticated match API.
// Never reuse keys, even when the recipient restarts during discovery.
export function newChannel(uuid: string, psm: number) {
  return {uuid, psm, down: secret(), up: secret()};
}

export function readChannel(data: string): ReturnType<typeof newChannel> {
  const c = JSON.parse(data);
  if (typeof c?.uuid !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(c.uuid) ||
      !Number.isInteger(c.psm) || c.psm < 128 || c.psm > 255 || c.up === c.down ||
      ![c.up, c.down].every(k => typeof k === 'string' && /^[a-zA-Z0-9_-]{43}$/.test(k))) {
    throw new Error('invalid_channel');
  }
  return c;
}

// LE CoC is an untrusted byte stream. One fresh JWE per message and per direction.
// The caller serialises reads and writes and terminates on any framing error.
export function frames(c: ReturnType<typeof newChannel>, host: boolean) {
  const tx = base64url.decode(host ? c.down : c.up);
  const rx = base64url.decode(host ? c.up : c.down);
  let sent = 0, received = 0;
  return {
    encode(message: unknown) {
      const data = new TextEncoder().encode(JSON.stringify({seq: ++sent, message}));
      return new CompactEncrypt(data).setProtectedHeader({alg: 'dir', enc: 'A256GCM'}).encrypt(tx);
    },
    async decode(frame: string) {
      const {plaintext} = await compactDecrypt(frame, rx, {
        keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
      });
      const packet = JSON.parse(new TextDecoder().decode(plaintext));
      if (packet.seq !== received + 1) throw new Error('unexpected_frame');
      received++;
      return packet.message;
    },
  };
}
