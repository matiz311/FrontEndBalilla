import {describe, expect, it} from 'vitest';
import {applyGoal, emptyBoard, lastUndoable, ownGoalsOf, replay, undoOf, type Goal} from '../../src/lib/p2p/board';
import type {Link} from '../../src/lib/p2p/link';
import {compact, decode, encode, toSdp, CodeError} from '../../src/lib/p2p/sdp';
import {LiveSession} from '../../src/lib/p2p/session';

// Gathered description of a real Chromium data channel (synthetic values).
const OFFER = [
  'v=0', 'o=- 7425115608951696196 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=candidate:100925478 1 udp 2113937151 f0b8f08b-10f8-4e8d-b7ae-eb2c96db15ff.local 49856 typ host generation 0 network-cost 999',
  'a=candidate:842163049 1 udp 1677729535 203.0.113.7 50000 typ srflx raddr 0.0.0.0 rport 0 generation 0',
  'a=candidate:3 1 tcp 1518280447 192.168.1.5 9 typ host tcptype active',
  'a=ice-ufrag:6Sxu', 'a=ice-pwd:ayg/yZCXiSsiOtHr/i+S3Fel', 'a=ice-options:trickle',
  'a=fingerprint:sha-256 8F:A7:0C:29:BB:D7:85:2E:28:86:AA:F3:BF:EA:60:4B:A8:DC:07:51:37:F1:FF:8C:6F:FE:56:7F:A1:CE:29:43',
  'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', '',
].join('\r\n');

describe('QR code of the direct link', () => {
  it('keeps credentials, fingerprint and UDP candidates in a short text', () => {
    const code = encode(compact(OFFER, 'offer', 'm1'));
    expect(code.length).toBeLessThan(260);
    const back = decode(code, 'offer', 'm1');
    const sdp = toSdp(back);
    expect(sdp).toContain('a=ice-ufrag:6Sxu\r\n');
    expect(sdp).toContain('a=ice-pwd:ayg/yZCXiSsiOtHr/i+S3Fel\r\n');
    expect(sdp).toContain('a=fingerprint:sha-256 8F:A7:0C:29:BB:D7:85:2E:28:86:AA:F3:BF:EA:60:4B:A8:DC:07:51:37:F1:FF:8C:6F:FE:56:7F:A1:CE:29:43');
    expect(sdp).toContain('f0b8f08b-10f8-4e8d-b7ae-eb2c96db15ff.local 49856 typ host');
    expect(sdp).toContain('203.0.113.7 50000 typ srflx');
    expect(sdp).not.toContain('tcp');
    expect(sdp).toContain('a=setup:actpass');
    expect(toSdp({...back, kind: 'answer'})).toContain('a=setup:active');
  });

  it('refuses codes of another kind, another match or malformed', () => {
    const code = encode(compact(OFFER, 'offer', 'm1'));
    expect(() => decode(code, 'answer', 'm1')).toThrow(CodeError);
    expect(() => decode(code.replace(':[2,', ':[1,'), 'offer', 'm1')).toThrow(/format/);
    expect(() => decode(code, 'offer', 'm2')).toThrow(/match/);
    expect(() => decode('https://example.invalid/invito#x', 'offer', 'm1')).toThrow(/format/);
    expect(() => decode(code.replace('6Sxu', '6S\\nxu'), 'offer', 'm1')).toThrow(/format/);
  });
});

const goal = (over: Partial<Goal> = {}): Goal => ({id: 'goal' + Math.random().toString(36).slice(2, 10), team: 'A', delta: 1, by: 'p1', ownGoal: false, ...over});

describe('scoreboard on the phones', () => {
  it('counts each goal once, within 0..99, and freezes when locked', () => {
    const g = goal();
    const b1 = applyGoal(emptyBoard(), g)!;
    expect([b1.a, b1.b, b1.seq]).toEqual([1, 0, 1]);
    expect(applyGoal(b1, g)).toBe(b1);                                  // repeated after a reconnection
    expect(applyGoal(emptyBoard(), goal({delta: -1}))).toBeNull();      // below 0
    expect(applyGoal({...b1, locked: true}, goal())).toBeNull();
  });

  it('tracks own goals per player and undoes only the player’s last goal', () => {
    let b = applyGoal(emptyBoard(), goal({id: 'ownowngoal1', team: 'B', by: 'p1', ownGoal: true}))!;
    b = applyGoal(b, goal({id: 'othergoal01', team: 'B', by: 'p2'}))!;
    expect(ownGoalsOf(b, 'p1')).toBe(1);
    const last = lastUndoable(b, 'p1')!;
    expect(last.id).toBe('ownowngoal1');
    b = applyGoal(b, undoOf(last, 'undoundo001'))!;
    expect([b.a, b.b, ownGoalsOf(b, 'p1')]).toEqual([0, 1, 0]);
    expect(lastUndoable(b, 'p1')).toBeNull();
    expect(applyGoal(b, undoOf(last, 'undoundo002'))).toBeNull();       // the same goal cannot be undone twice
    expect(applyGoal(b, {...undoOf(last, 'undoundo003'), by: 'p2'})).toBeNull();
  });

  it('rebuilds a received board step by step and rejects an invalid one', () => {
    const goals = [goal({id: 'aaaaaaaa1'}), goal({id: 'aaaaaaaa2', team: 'B'})];
    expect(replay(goals, false)).toMatchObject({a: 1, b: 1, seq: 2});
    expect(replay([goal({delta: -1})], false)).toBeNull();
    expect(replay([{id: 'x'}], false)).toBeNull();
    expect(replay(goals, 'yes')).toBeNull();
    expect(applyGoal(emptyBoard(), {...goal(), delta: 3} as unknown as Goal)).toBeNull();
    expect(applyGoal(emptyBoard(), {...goal(), team: 'C'} as unknown as Goal)).toBeNull();
  });
});

/** Two ends of an in-memory channel, delivering asynchronously like a data channel. */
function pipe(): [Link, Link] {
  const make = (): Link & {peer?: Link & {deliver(m: unknown): void}; deliver(m: unknown): void; isOpen: boolean} => ({
    isOpen: true,
    get open() { return this.isOpen; },
    send(m: unknown) { if (!this.isOpen) return false; const p = this.peer!; const copy = JSON.parse(JSON.stringify(m)); queueMicrotask(() => p.deliver(copy)); return true; },
    deliver(m: unknown) { if (this.isOpen) this.onMessage?.(m); },
    close() { if (!this.isOpen) return; this.isOpen = false; this.onClose?.(); this.peer!.close(); },
  });
  const a = make(), b = make();
  a.peer = b as never; b.peer = a as never;
  return [a, b];
}
const settle = () => new Promise(r => setTimeout(r, 0));

describe('star session of a double (hub = author)', () => {
  function table() {
    const hub = new LiveSession('m1', 'p1', 'hub');
    hub.setRoster(['p1', 'p2', 'p3', 'p4']);
    const guests = ['p2', 'p3', 'p4'].map(id => {
      const s = new LiveSession('m1', id, 'guest');
      s.setRoster(['p1', 'p2', 'p3', 'p4']);
      const [h, g] = pipe();
      hub.addGuest(h);
      s.setHub(g);
      return s;
    });
    return {hub, guests};
  }

  it('every phone sees every goal, ordered by the hub', async () => {
    const {hub, guests} = table();
    await settle();
    expect(hub.snapshot().peers.sort()).toEqual(['p2', 'p3', 'p4']);
    hub.tap('A', 1, false);
    guests[0]!.tap('A', 1, false);
    guests[2]!.tap('A', 1, true);                                       // own goal of p4 (team B): goal to A
    await settle(); await settle();
    for (const s of [hub, ...guests]) expect([s.board.a, s.board.b, s.board.seq]).toEqual([3, 0, 3]);
    expect(ownGoalsOf(guests[2]!.board, 'p4')).toBe(1);
    guests[2]!.undo();
    await settle(); await settle();
    for (const s of [hub, ...guests]) expect([s.board.a, ownGoalsOf(s.board, 'p4')]).toEqual([2, 0]);
  });

  it('relays server hints and freezes the board on the first signature', async () => {
    const {hub, guests} = table();
    let hints = 0;
    guests[1]!.onHint(() => hints++);
    hub.onHint(() => hints++);
    await settle();
    guests[0]!.hint();
    guests[0]!.lock();
    await settle(); await settle();
    expect(hints).toBe(2);
    for (const s of [hub, ...guests]) expect(s.board.locked).toBe(true);
    expect(guests[1]!.tap('B', 1, false)).toBe(false);
  });

  it('refuses a phone outside the roster or another match, and goals scored for someone else', async () => {
    const hub = new LiveSession('m1', 'p1', 'hub');
    hub.setRoster(['p1', 'p2']);
    const intruder = new LiveSession('m1', 'p9', 'guest');
    const [h, g] = pipe();
    hub.addGuest(h); intruder.setHub(g);
    await settle();
    expect(h.open).toBe(false);
    const ok = new LiveSession('m1', 'p2', 'guest');
    ok.setRoster(['p1', 'p2']);
    const [h2, g2] = pipe();
    hub.addGuest(h2); ok.setHub(g2);
    await settle();
    g2.send({t: 'goal', goal: goal({by: 'p1'})});                         // p2 pretending to be p1
    await settle();
    expect(hub.board.seq).toBe(0);
  });

  it('a hub that restarted takes back the board from the phone that reconnects', async () => {
    const guest = new LiveSession('m1', 'p2', 'guest');
    guest.setRoster(['p1', 'p2']);
    guest.board = replay([goal({id: 'bbbbbbbb1', by: 'p2', team: 'B'})], false)!;
    const fresh = new LiveSession('m1', 'p1', 'hub');
    fresh.setRoster(['p1', 'p2']);
    const [h, g] = pipe();
    fresh.addGuest(h); guest.setHub(g);
    await settle(); await settle();
    expect([fresh.board.b, guest.board.b]).toEqual([1, 1]);
  });
});

describe('reconnection of the scoreboard', () => {
  function pair() {
    const hub = new LiveSession('m1', 'p1', 'hub');
    const guest = new LiveSession('m1', 'p2', 'guest');
    for (const s of [hub, guest]) s.setRoster(['p1', 'p2']);
    const connect = () => {
      const [h, g] = pipe(); hub.addGuest(h); guest.setHub(g); return {h, g};
    };
    return {hub, guest, connect};
  }

  it('resends a tap lost before delivery after reconnecting, using the same id', async () => {
    const {hub, guest, connect} = pair();
    const first = connect();
    expect(guest.snapshot().hubOnline).toBe(false); // wait for the initial board
    await settle();
    expect(guest.tap('B', 1, false)).toBe(true);
    expect(guest.snapshot().pending).toBe(true);
    expect(guest.tap('B', 1, false)).toBe(false); // no unconfirmed second touch
    guest.reconnectPending(); // queued event dropped, before delivery
    expect(first.g.open).toBe(false);
    await settle();
    expect(hub.board.b).toBe(0);
    expect(guest.snapshot()).toMatchObject({hubOnline: false, pending: true});
    hub.tap('A', 1, false); // author continues while the other phone is disconnected
    connect();
    await settle(); await settle();
    expect(hub.board).toEqual(guest.board);
    expect([hub.board.a, hub.board.b, hub.board.seq]).toEqual([1, 1, 2]);
    expect(guest.snapshot()).toMatchObject({hubOnline: true, pending: false});
  });

  it('does not count the same tap twice if only the acknowledgement was lost', async () => {
    const {hub, guest, connect} = pair();
    const first = connect();
    await settle();
    guest.tap('A', 1, true);
    await Promise.resolve(); // event received, board response still queued
    expect(hub.board.a).toBe(1);
    expect(guest.snapshot().pending).toBe(true);
    first.g.close();
    connect();
    await settle(); await settle();
    expect(hub.board).toEqual(guest.board);
    expect([hub.board.a, hub.board.seq, ownGoalsOf(guest.board, 'p2')]).toEqual([1, 1, 1]);
    expect(guest.snapshot().pending).toBe(false);
  });

  it('reports a correction rejected because of a concurrent correction', async () => {
    const {hub, guest, connect} = pair();
    connect();
    hub.tap('A', 1, false);
    await settle();
    expect(guest.tap('A', -1, false)).toBe(true);
    hub.tap('A', -1, false); // no more goals to remove when guest tap arrives
    await settle(); await settle();
    expect(guest.snapshot().pending).toBe(false);
    expect(guest.snapshot().deliveryNotice).toMatch(/non applicato/);
    expect(hub.board).toEqual(guest.board);
    expect(hub.board.a).toBe(0);
  });

  it('does not silently retry a pending tap once the board is locked', async () => {
    const {hub, guest, connect} = pair();
    const first = connect();
    await settle();
    guest.tap('B', 1, false);
    first.g.close();
    hub.lock();
    connect();
    await settle(); await settle();
    expect(guest.snapshot().pending).toBe(false);
    expect(guest.snapshot().deliveryNotice).toMatch(/fermo/);
    expect(hub.board).toEqual(guest.board);
    expect(hub.board.b).toBe(0);
    expect(guest.board.locked).toBe(true);
  });

  it('allows manual reconciliation only while disconnected', async () => {
    const {hub, guest, connect} = pair();
    const first = connect();
    await settle();
    guest.tap('B', 1, false);
    guest.abandonPending();
    expect(guest.snapshot().pending).toBe(true);
    first.g.close();
    guest.abandonPending();
    expect(guest.snapshot().pending).toBe(false);
    expect(guest.snapshot().deliveryNotice).toMatch(/potrebbe essere già stato contato/);
    connect();
    await settle();
    expect(hub.board.b).toBe(0);
  });

  it('rejects a recovered board with an unknown player', async () => {
    const {hub, guest, connect} = pair();
    guest.board = replay([goal({by: 'unknown'})], false)!;
    const {g} = connect();
    await settle();
    expect(g.open).toBe(false);
    expect(hub.board.seq).toBe(0);
  });

  it('keeps a locked scoreboard locked even if an old board arrives', async () => {
    const {hub, guest, connect} = pair();
    const {h} = connect();
    await settle();
    guest.lock();
    h.send({t: 'board', goals: [], locked: false});
    await settle();
    expect(guest.board.locked).toBe(true);
    expect(hub.board.locked).toBe(true);
  });
});
