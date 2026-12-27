import {describe, expect, it} from 'vitest';
import {friendlySide, listed, percent, rated, ratedSide, training} from '../../src/lib/training';
import {alertsOf} from '../../src/lib/alerts';
import {LiveSession} from '../../src/lib/p2p/session';
import type {FriendlyMatch, HistoryItem, PublicParticipant} from '../../src/lib/types';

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

describe('andamento delle partite con Elo', () => {
  const p = (alias: string, team: 'A' | 'B', slot = 0, tag = 1): PublicParticipant => ({alias, tag, team, slot});
  const single = [p('Ada', 'A'), p('Luca', 'B')], double = [p('Ada', 'A'), p('Sara', 'A', 1), p('Luca', 'B'), p('Ugo', 'B', 1)];
  const h = (score: [number, number] | null, deltaMilli: number, over: Partial<HistoryItem> = {}): HistoryItem =>
    ({eventSeq: 1, matchId: 'm', decidedAt: 1, team: 'A', score, voided: false, beforeMilli: 1_000_000, deltaMilli, afterMilli: 1_000_000 + deltaMilli, participants: single, ...over});
  it('conta come le amichevoli, con Elo attuale e variazione, senza i risultati annullati', () => {
    const r = rated([h([0, 10], -90_000, {voided: true}), h([10, 7], 15_000, {afterMilli: 1_005_000}), h([10, 6], -10_000, {team: 'B', participants: double})]);
    expect(r).toMatchObject({played: 2, won: 1, scored: 16, conceded: 17, form: ['loss', 'win'], ratingMilli: 1_005_000, formDeltaMilli: 5_000});
    expect(r.formats.map(([k, t]) => [k, t.played])).toEqual([['Singolo', 1], ['Doppio', 1]]);
    expect(rated([h([1, 0], 5, {voided: true})])).toMatchObject({played: 0, ratingMilli: null});
  });
  it('non elenca le partite scadute e annullate', () => {
    const all = ['invited', 'paired', 'pending', 'confirmed', 'contested', 'expired', 'cancelled', 'voided'] as const;
    expect(all.filter(status => listed({status}))).toEqual(['invited', 'paired', 'pending', 'confirmed', 'contested']);
  });
  it('la variazione riguarda le stesse dieci partite dell’andamento', () => {
    const r = rated(Array.from({length: 12}, () => h([10, 1], 1_000)));
    expect([r.played, r.form.length, r.formDeltaMilli]).toEqual([12, 10, 10_000]);
  });
  it('chiama «Tu» il giocatore, anche nel doppio e con un omonimo', () => {
    expect([ratedSide({team: 'A', participants: single}, 'mine'), ratedSide({team: 'A', participants: single}, 'theirs')]).toEqual(['Tu', 'Luca']);
    expect(ratedSide({team: 'A', participants: double}, 'mine', {alias: 'Ada', tag: 1})).toBe('Tu e Sara');
    expect(ratedSide({team: 'A', participants: double}, 'mine')).toBe('Ada e Sara');
    expect(ratedSide({team: 'A', participants: [p('Ada', 'A', 0, 2), p('Ada', 'A', 1, 1), p('Luca', 'B')]}, 'mine', {alias: 'Ada', tag: 1})).toBe('Tu e Ada');
    expect(ratedSide({team: 'A', participants: [p('Ada', 'A')]}, 'theirs')).toBe('Avversari');
  });
});

describe('avvisi', () => {
  it('richieste, partite e inviti ricevuti, con le chiavi del controllo in background', () => {
    const list = alertsOf({
      contacts: [{alias: 'Mario Rossi', tag: 7, relation: 'incoming', ratingMilli: null}, {alias: 'Sara', tag: 1, relation: 'outgoing', ratingMilli: null}],
      invites: [], tables: [{matchId: 'm1', format: '1v1', alias: 'Ada', tag: 2}]});
    expect(list.map(a => a.key)).toEqual(['tab:m1', 'req:Mario Rossi#0007']);
    expect(alertsOf({contacts: [], invites: [], declined: [{id: 'i1', matchId: 'm2', alias: 'Sara', tag: 1, team: 'B', slot: 0}]}))
      .toEqual([{key: 'dec:i1', kind: 'declined', who: 'Sara', matchId: 'm2'}]);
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
