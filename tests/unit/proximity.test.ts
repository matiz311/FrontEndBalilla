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
