import {afterEach, describe, expect, it, vi} from 'vitest';
import type {Link} from '../../src/lib/p2p/link';
import {LiveSession} from '../../src/lib/p2p/session';
import {cardByHandle, emptyCard, readCard, rememberCard, seenCards, SEEN_MAX, type LocalCard} from '../../src/lib/cards';

// Player cards on the phones (ADR 0015): exchanged over the table's direct link, checked, cached with a limit.
const card = (over: Partial<LocalCard> = {}): LocalCard => ({...emptyCard(), rev: 1, nickname: 'Punta', avatar: 'rocket', color: 'gold', role: 'attack', ...over});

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

describe('card from another phone', () => {
  it('keeps only valid, known fields', () => {
    expect(readCard({...card(), extra: 'x'})).toEqual(card());
    for (const bad of [{nickname: 'a\u200bb'}, {nickname: 'x'.repeat(33)}, {role: 'goalie'}, {avatar: 'unicorn'}, {color: 'pink'},
      {hand: 'feet'}, {shot: 'magic'}, {photo: 'javascript:alert(1)'}, {cover: 'UklGR' + 'A'.repeat(14_000)}, {rev: -1}, {rev: 1.5}])
      expect(readCard({...card(), ...bad})).toBeNull();
    expect(readCard(null)).toBeNull();
    expect(readCard([card()])).toBeNull();
  });
});

describe('cards over the table link', () => {
  async function table() {
    const hub = new LiveSession('m1', 'p1', 'hub'), g2 = new LiveSession('m1', 'p2', 'guest'), g3 = new LiveSession('m1', 'p3', 'guest');
    for (const s of [hub, g2, g3]) s.setRoster(['p1', 'p2', 'p3']);
    hub.setCard(card({nickname: 'Hub'}));
    g2.setCard(card({nickname: 'Due', rev: 5}));
    const [h2, l2] = pipe(), [h3, l3] = pipe();
    hub.addGuest(h2); g2.setHub(l2); await settle(); await settle();
    hub.addGuest(h3); g3.setHub(l3); await settle(); await settle();
    return {hub, g2, g3};
  }
  it('every phone gets the cards of the others, also when it links later', async () => {
    const {hub, g2, g3} = await table();
    expect(hub.cardOf('p2')?.nickname).toBe('Due');
    expect(g2.cardOf('p1')?.nickname).toBe('Hub');
    expect(g3.cardOf('p1')?.nickname).toBe('Hub');
    expect(g3.cardOf('p2')?.nickname).toBe('Due');                       // relayed by the hub
    g3.setCard(card({nickname: 'Tre', rev: 9}));
    await settle(); await settle();
    expect(g2.cardOf('p3')?.nickname).toBe('Tre');
    expect(hub.board.goals).toEqual([]);                                // cards never touch the score
  });
  it('a phone speaks only for itself; older or invalid cards are ignored', async () => {
    const {hub, g2} = await table();
    const link = (hub as unknown as {guests: Map<string, Link>}).guests.get('p2')!;
    // p2's phone sends a card through its own link: it is p2's card, whatever playerId it claims.
    (g2 as unknown as {hub: Link}).hub.send({t: 'card', playerId: 'p3', card: card({nickname: 'Finto', rev: 99})});
    await settle(); await settle();
    expect(hub.cardOf('p3')).toBeUndefined();
    expect(hub.cardOf('p2')?.nickname).toBe('Finto');
    (g2 as unknown as {hub: Link}).hub.send({t: 'card', card: card({nickname: 'Vecchio', rev: 2})});
    (g2 as unknown as {hub: Link}).hub.send({t: 'card', card: {nickname: 7}});
    await settle(); await settle();
    expect(hub.cardOf('p2')?.nickname).toBe('Finto');
    expect(link.open).toBe(true);                                        // a bad card does not drop the link
    hub.setRoster(['p1', 'p2', 'p3']);
    const [h9, l9] = pipe(), stranger = new LiveSession('m1', 'p9', 'guest');
    stranger.setRoster(['p1']); stranger.setCard(card({rev: 3}));
    hub.addGuest(h9); stranger.setHub(l9); await settle(); await settle();
    expect(hub.cardOf('p9')).toBeUndefined();                           // outside the roster: no link, no card
  });
});

describe('cache of the cards seen at the table', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const storage = (quota = Infinity) => {
    const data: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data[k] ?? null,
      setItem: (k: string, v: string) => { if (v.length > quota) throw new Error('QuotaExceededError'); data[k] = v; },
      removeItem: (k: string) => { delete data[k]; },
    });
    return data;
  };
  it('finds a card by alias#number or by a unique alias, newest wins', () => {
    storage();
    rememberCard('p2', 'Mario', 193, card({nickname: 'Uno', rev: 5}), 10);
    rememberCard('p3', 'mario', 42, card({nickname: 'Due'}), 11);
    rememberCard('p4', 'Chiara', 7, card({nickname: 'Tre'}), 12);
    expect(cardByHandle('Mario#0193')?.card.nickname).toBe('Uno');
    expect(cardByHandle('MARIO#42')?.card.nickname).toBe('Due');
    expect(cardByHandle('mario')).toBeNull();                           // two remembered Marios
    expect(cardByHandle('chiara')?.card.nickname).toBe('Tre');
    rememberCard('p2', 'Mario', 193, card({nickname: 'Vecchia', rev: 4}), 20);
    expect(cardByHandle('Mario#193')?.card.nickname).toBe('Uno');
  });
  it('keeps at most the newest cards and survives a full storage', () => {
    storage();
    for (let i = 0; i < SEEN_MAX + 5; i++) rememberCard('p' + i, 'A' + i, i + 1, card(), i);
    expect(seenCards()).toHaveLength(SEEN_MAX);
    expect(seenCards().some(s => s.playerId === 'p0')).toBe(false);
    storage(3000);
    const image = 'UklGR' + 'A'.repeat(4000);
    expect(() => rememberCard('pz', 'Z', 1, card({cover: image}), 99)).not.toThrow();
  });
  it('ignores a damaged cache', () => {
    const data = storage();
    data['balilla.seen-cards'] = '{"no": 1}';
    expect(seenCards()).toEqual([]);
    data['balilla.seen-cards'] = '[{"playerId": "p1", "alias": "A", "seenAt": 1, "card": {"nickname": 3}}]';
    expect(seenCards()).toEqual([]);
  });
});

describe('stile della scheda (ADR 0018)', () => {
  const base = {rev: 1, nickname: 'Bomber', role: 'any', hand: '', shot: '', avatar: 'ball', color: 'gold', photo: '', cover: ''};
  it('una scheda di un’app precedente prende i valori predefiniti', () => {
    const c = readCard(base)!;
    expect([c.motto, c.title, c.frame, c.pattern, c.emblems]).toEqual(['', '', '', '', []]);
  });
  it('legge motto, titolo, cornice, copertina disegnata ed emblemi', () => {
    const c = readCard({...base, motto: 'Mai una rullata', title: 'bomber', frame: 'gold', pattern: 'pitch', emblems: ['cup', 'cup', 'star', 'bolt', 'flame']})!;
    expect(c).toMatchObject({motto: 'Mai una rullata', title: 'bomber', frame: 'gold', pattern: 'pitch', emblems: ['cup', 'star', 'bolt']});
  });
  it('scarta solo i campi nuovi non validi, non la scheda', () => {
    const c = readCard({...base, motto: 'x'.repeat(81), title: 're', frame: 1, pattern: '<b>', emblems: ['initial', 'nope']})!;
    expect([c.nickname, c.motto, c.title, c.frame, c.pattern, c.emblems]).toEqual(['Bomber', '', '', '', '', []]);
  });
});
