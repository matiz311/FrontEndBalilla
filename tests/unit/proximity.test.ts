import {expect, it} from 'vitest';
import {radioName, verifyRadio} from '../../src/lib/p2p/proximity';

it('does not advertise a stable player identifier across matches', async () => {
  expect(await radioName('m', 'a')).not.toBe(await radioName('m2', 'a'));
  expect(await radioName('m', 'a')).not.toBe(await radioName('m', 'b'));
});

it.each([true, false])('opens only for matching radio handshakes (match=%s)', async same => {
  type Slot = {key: string; to: string | null; box: string | null};
  const slots = new Map<number, Slot>();
  const signal = (i: number) => async (key: string, to: string | null, box: string | null) => {
    const remote = slots.get(1 - i);
    if (!slots.has(i) || (box && remote?.key === to)) slots.set(i, {key, to, box});
    return {key: remote?.key ?? null, box: remote?.to === key ? remote.box : null};
  };
  const results = await Promise.all([
    verifyRadio('m', 'a', 'b', 'a'.repeat(43), signal(0), () => true),
    verifyRadio('m', 'b', 'a', (same ? 'a' : 'b').repeat(43), signal(1), () => true),
  ]);
  expect(results).toEqual([same, same]);
  for (const slot of slots.values()) expect(slot.box).not.toContain('a'.repeat(43));
});

import {frames, newChannel, readChannel} from '../../src/lib/p2p/ble-frames';
import {identity, seal, unseal} from '../../src/lib/p2p/envelope';

it('delivers the creator’s BLE invitation only to the intended guest of the match', async () => {
  const guest = await identity(), stranger = await identity();
  const context = {match: 'm', from: 'a', peer: 'b', kind: 'ble'} as const;
  const offer = newChannel(crypto.randomUUID(), 165);
  const box = await seal(guest.key, context, JSON.stringify(offer));
  expect(box).not.toContain(offer.up);
  expect(readChannel(await unseal(guest.privateKey, context, box))).toEqual(offer);
  await expect(unseal(stranger.privateKey, context, box)).rejects.toThrow();
  await expect(unseal(guest.privateKey, {...context, match: 'other'}, box)).rejects.toThrow();
  await expect(unseal(guest.privateKey, {...context, kind: 'offer'}, box)).rejects.toThrow();
  expect(() => readChannel(JSON.stringify({...offer, psm: 0}))).toThrow();
});

it('carries the full board over BLE, rejecting replays, out-of-order frames and wrong directions', async () => {
  const channel = newChannel(crypto.randomUUID(), 128);
  const hub = frames(channel, true), guest = frames(channel, false);
  const hello = await guest.encode({t: 'hello'});
  await expect(hub.decode(hello)).resolves.toEqual({t: 'hello'});
  await expect(hub.decode(hello)).rejects.toThrow();
  const board = {t: 'board', a: 1, b: 0, note: 'dati di prova'.repeat(3200)};
  const first = await hub.encode(board), next = await hub.encode({t: 'ping'});
  expect(first).not.toContain('dati di prova');
  await expect(guest.decode(next)).rejects.toThrow();
  await expect(hub.decode(first)).rejects.toThrow();
  await expect(guest.decode(first)).resolves.toEqual(board);
  await expect(guest.decode(next)).resolves.toEqual({t: 'ping'});
});
