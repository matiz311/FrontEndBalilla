import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {FriendlyMatch} from '../../src/lib/types';
import {currentFriendly, dropFriendly, keepCurrent, queueFriendly, sendFriendly, unsentFriendly} from '../../src/lib/friendly-outbox';

const f = (id: string): FriendlyMatch => ({id, format: '1v1', team: 'A', names: [], score: [10, 3], startedAt: 1, endedAt: 2});
const ids = (account: string) => unsentFriendly(account).map(x => x.id);
const never = () => false;
let full = false;

beforeEach(() => {
  const data = new Map<string, string>();
  full = false;
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => { if (full) throw new Error('quota'); data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  });
});

describe('amichevoli sul telefono', () => {
  it('un altro account non vede e non invia i risultati del primo', async () => {
    queueFriendly('ann', f('a')); keepCurrent('ann', {id: 'x'});
    const send = vi.fn(async () => undefined);
    expect(await sendFriendly('bob', send, never)).toEqual({waiting: 0, refused: []});
    expect(send).not.toHaveBeenCalled();
    expect(currentFriendly('bob')).toBeNull();
    expect([ids('ann'), currentFriendly('ann')]).toEqual([['a'], {id: 'x'}]);
  });
  it('i dati salvati fino alla 0.5.2 passano una volta sola al primo account', () => {
    localStorage.setItem('balilla.friendly.unsent', JSON.stringify([f('old')]));
    localStorage.setItem('balilla.friendly.current', JSON.stringify({id: 'c'}));
    expect([ids('ann'), currentFriendly('ann')]).toEqual([['old'], {id: 'c'}]);
    expect([ids('bob'), currentFriendly('bob')]).toEqual([[], null]);
  });
  it('un risultato messo in coda durante un invio non si perde', async () => {
    queueFriendly('ann', f('a'));
    const r = await sendFriendly('ann', async () => { queueFriendly('ann', f('b')); }, never);
    expect([r.waiting, ids('ann')]).toEqual([1, ['b']]);
  });
  it('distingue la rete assente dal rifiuto e continua con gli altri', async () => {
    for (const id of ['net', 'bad', 'ok']) queueFriendly('ann', f(id));
    const r = await sendFriendly('ann', async x => { if (x.id !== 'ok') throw new Error(x.id); }, e => (e as Error).message === 'bad');
    expect([r, ids('ann')]).toEqual([{waiting: 1, refused: ['bad']}, ['net', 'bad']]);
    dropFriendly('ann', r.refused);
    expect(ids('ann')).toEqual(['net']);
  });
  it('dice quando il telefono non ha spazio', () => {
    full = true;
    expect(queueFriendly('ann', f('a'))).toBe(false);
  });
  it('dati rovinati: coda vuota', () => {
    localStorage.setItem('balilla.friendly.unsent.ann', '{"a":1}');
    expect(ids('ann')).toEqual([]);
  });
});
