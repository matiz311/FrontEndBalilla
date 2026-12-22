import {describe, expect, it} from 'vitest';
import {friendlySide, percent, training} from '../../src/lib/training';
import {alertsOf} from '../../src/lib/alerts';
import {LiveSession} from '../../src/lib/p2p/session';
import type {FriendlyMatch} from '../../src/lib/types';

const f = (score: [number, number], over: Partial<FriendlyMatch> = {}): FriendlyMatch =>
  ({id: 'x', format: '1v1', team: 'A', names: ['Luca'], score, startedAt: 1, endedAt: 2, ...over});

describe('andamento delle amichevoli', () => {
  it('conta vittorie, pareggi, gol, stile e ruolo', () => {
    const t = training([f([10, 4], {style: 'Rullata', roles: ['attack', 'defence', null, null]}), f([3, 3], {style: 'Rullata'}), f([10, 6], {team: 'B'})]);
    expect(t).toMatchObject({played: 3, won: 1, drawn: 1, scored: 19, conceded: 17, form: ['loss', 'draw', 'win']});
    expect(t.styles).toEqual([['Rullata', {played: 2, won: 1, drawn: 1, scored: 13, conceded: 7}]]);
    expect(t.roles.map(([k, v]) => [k, v.played])).toEqual([['attack', 1]]);
    expect(percent(t)).toBe(33);
    expect(training([])).toMatchObject({played: 0, form: []});
  });
  it('mostra il nome della squadra quando c’è', () => {
    expect(friendlySide(f([1, 0]), 'theirs')).toBe('Luca');
    const d = f([1, 0], {format: '2v2', names: ['Sara', 'Ugo', ''], teamNames: ['', 'Ospiti']});
    expect([friendlySide(d, 'mine'), friendlySide(d, 'theirs')]).toEqual(['Tu e Sara', 'Ospiti']);
  });
});

describe('avvisi', () => {
  it('richieste, partite e inviti ricevuti, con le chiavi del controllo in background', () => {
    const list = alertsOf({
      contacts: [{alias: 'Mario Rossi', tag: 7, relation: 'incoming', ratingMilli: null}, {alias: 'Sara', tag: 1, relation: 'outgoing', ratingMilli: null}],
      invites: [], tables: [{matchId: 'm1', format: '1v1', alias: 'Ada', tag: 2}]});
    expect(list.map(a => a.key)).toEqual(['tab:m1', 'req:Mario Rossi#0007']);
    expect(alertsOf({contacts: [], invites: []})).toEqual([]);           // older service: no tables
  });
});

describe('segnapunti del creatore dopo un riavvio', () => {
  const goal = (id: string, by = 'p1') => ({id: id.padEnd(8, 'x'), team: 'A', delta: 1, by, ownGoal: false});
  it('riprende i gol salvati, una volta sola e solo se tornano', () => {
    const hub = () => { const s = new LiveSession('m', 'p1', 'hub'); s.setRoster(['p1', 'p2']); return s; };
    const s = hub();
    expect(s.restore([goal('a'), goal('b')])).toBe(true);
    expect(s.board.a).toBe(2);
    expect(s.restore([goal('c')])).toBe(false);
    for (const bad of [null, 'x', [], [{...goal('a'), delta: 5}], [goal('a', 'sconosciuto')], [goal('a'), goal('a')]]) expect(hub().restore(bad)).toBe(false);
  });
});
