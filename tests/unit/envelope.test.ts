import {describe, it, expect} from 'vitest';
import {identity, seal, unseal} from '../../src/lib/p2p/envelope';

const context = {match: 'm', from: 'a', peer: 'b', kind: 'offer' as const};
const sdp = 'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n';

describe('automatic connection', () => {
  it('encrypts the description for the current attempt and binds it to the pair and match', async () => {
    const receiver = await identity(), other = await identity();
    expect(receiver.key).toMatch(/^B[A-Za-z0-9_-]{86}$/);
    const box = await seal(receiver.key, context, sdp);
    expect(box).not.toContain('webrtc-datachannel');
    expect(await unseal(receiver.privateKey, context, box)).toBe(sdp);
    await expect(unseal(other.privateKey, context, box)).rejects.toThrow();
    for (const change of [{match: 'n'}, {from: 'c'}, {peer: 'd'}, {kind: 'answer' as const}]) {
      await expect(unseal(receiver.privateKey, {...context, ...change}, box)).rejects.toThrow();
    }
  });
  it('rejects a second media section', async () => {
    const receiver = await identity();
    const box = await seal(receiver.key, context, sdp + 'm=audio 9 RTP/AVP 0\r\n');
    await expect(unseal(receiver.privateKey, context, box)).rejects.toThrow();
  });
});
