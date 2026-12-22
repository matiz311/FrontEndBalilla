import {afterEach, expect, it, vi} from 'vitest';
import {connect} from '../../src/lib/p2p/connect';
import {LiveSession} from '../../src/lib/p2p/session';
import type {Link} from '../../src/lib/p2p/link';

const state = vi.hoisted(() => ({nearby: [] as Link[], instantFailure: true}));
vi.mock('../../src/lib/platform', () => ({native: true, apiBase: () => '/v1'}));
vi.mock('../../src/native/ble', () => ({
  BleLink: class {
    transport = 'Bluetooth';
    open = false;
    ended = false;
    async start() { if (state.instantFailure) throw new Error('unsupported'); }
    close() { this.ended = true; }
  },
}));
vi.mock('../../src/native/nearby', () => ({
  prepare: async () => true,
  NearbyLink: class {
    transport = 'Nearby' as const;
    open = false;
    ended = false;
    async start() { this.open = true; state.nearby.push(this); }
    close() { this.ended = true; this.open = false; }
    send() { return this.open; }
  },
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  state.nearby.length = 0;
});

it.each([true, false])('keeps discovery open after an asymmetric BLE failure (immediate=%s)', async instant => {
  state.instantFailure = instant;
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', Object.assign(new EventTarget(), {hidden: false}));
  vi.stubGlobal('navigator', {onLine: true});
  vi.useFakeTimers();
  const host = new LiveSession('match', 'creator', 'hub');
  host.setRoster(['creator', 'guest']);
  const stop = connect(host, 'guest', () => {});
  try {
    await vi.dynamicImportSettled();
    // The guest may need the whole first window before looking for the creator.
    await vi.advanceTimersByTimeAsync(23000);
    expect(state.nearby).toHaveLength(1);
    const link = state.nearby[0]!;
    expect(link.open).toBe(true);
    link.onMessage?.({t: 'hello', v: 3, playerId: 'guest', matchId: 'match', goals: [], disputes: [], locked: false});
    expect(host.connected).toBe(true);
    stop();
    expect(link.open).toBe(true);
  } finally { stop(); host.close(); }
});
