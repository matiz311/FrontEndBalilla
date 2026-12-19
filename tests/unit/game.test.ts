import {describe, expect, it} from 'vitest';
import {abacus, gameState, stateText} from '../../src/lib/game';

const label = (t: 'A' | 'B') => `Squadra ${t}`;

describe('gameState', () => {
  it('is open before 9', () => {
    expect(gameState(0, 0)).toEqual({kind: 'open'});
    expect(gameState(8, 3)).toEqual({kind: 'open'});
  });
  it('marks match point at 9 when the other team is below 9', () => {
    expect(gameState(9, 4)).toEqual({kind: 'matchPoint', leader: 'A'});
    expect(gameState(2, 9)).toEqual({kind: 'matchPoint', leader: 'B'});
  });
  it('wins at 10 with a two-goal lead', () => {
    expect(gameState(10, 8)).toEqual({kind: 'won', leader: 'A'});
    expect(gameState(3, 10)).toEqual({kind: 'won', leader: 'B'});
  });
  it('goes to advantages from 9 all, without limit', () => {
    expect(gameState(9, 9)).toEqual({kind: 'deuce'});
    expect(gameState(10, 9)).toEqual({kind: 'advantage', leader: 'A'});
    expect(gameState(10, 10)).toEqual({kind: 'deuce'});
    expect(gameState(23, 24)).toEqual({kind: 'advantage', leader: 'B'});
    expect(gameState(26, 24)).toEqual({kind: 'won', leader: 'A'});
  });
  it('words each state for the table', () => {
    expect(stateText(gameState(9, 9), label)).toBe('Ai vantaggi: vince chi va avanti di 2.');
    expect(stateText(gameState(12, 11), label)).toBe('Vantaggio Squadra A: manca un gol.');
    expect(stateText(gameState(1, 2), label)).toBeNull();
  });
});

describe('abacus', () => {
  it('groups every 10 goals in a block and restarts the rod', () => {
    expect(abacus(0)).toEqual({tens: 0, scored: 0, free: 10});
    expect(abacus(7)).toEqual({tens: 0, scored: 7, free: 3});
    expect(abacus(10)).toEqual({tens: 1, scored: 0, free: 10});
    expect(abacus(23)).toEqual({tens: 2, scored: 3, free: 7});
  });
});
