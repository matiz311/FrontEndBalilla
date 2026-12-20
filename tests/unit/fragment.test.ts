import {describe, expect, it} from 'vitest';
import {TABLE, tableSeats, parseToken, takeFragmentToken, tokenLink} from '../../src/lib/fragment';

// Synthetic tokens with the server format: purpose + "." + 43 base64url characters (32 random bytes).
const body = 'A'.repeat(42) + 'Q';
const pairing = `pairing.${body}`;

describe('token links', () => {
  it('accepts a bare token, a link with the token in the fragment and an encoded fragment', () => {
    expect(parseToken(pairing, 'pairing')).toBe(pairing);
    expect(parseToken(`https://balilla.example/invito#${pairing}`, 'pairing')).toBe(pairing);
    expect(parseToken(`  #${encodeURIComponent(pairing)} `, 'pairing')).toBe(pairing);
  });

  it('rejects tokens of another purpose or with a wrong length or last character', () => {
    expect(parseToken(pairing, 'share')).toBeNull();
    expect(parseToken(`pairing.${'A'.repeat(42)}`, 'pairing')).toBeNull();
    expect(parseToken(`pairing.${'A'.repeat(42)}B`, 'pairing')).toBeNull();
    expect(parseToken('qualcosa', 'pairing')).toBeNull();
  });

  it('builds links with the token in the fragment only', () => {
    const link = tokenLink('share', `share.${body}`, 'https://balilla.example');
    expect(link).toBe(`https://balilla.example/condiviso/#share.${body}`);
    expect(parseToken(tokenLink('pairing', `pairing.${body}`, 'https://matiz311.github.io/FrontEndBalilla'), 'pairing')).toBe(`pairing.${body}`);
    expect(new URL(link).search).toBe('');
  });

  it('removes the fragment from the address after reading it', () => {
    const calls: string[] = [];
    const loc = {hash: `#${pairing}`, pathname: '/invito', search: ''} as Location;
    const hist = {state: null, replaceState: (_s: unknown, _t: string, url: string) => calls.push(url)} as unknown as History;
    expect(takeFragmentToken('pairing', loc, hist)).toBe(pairing);
    expect(calls).toEqual(['/invito']);
  });
});

it('accepts two or three distinct seat invitations, never unrelated tokens', () => {
  const b = 'pairing.' + 'B'.repeat(42) + 'Q', c = 'pairing.' + 'C'.repeat(42) + 'Q';
  expect(tableSeats(TABLE + [pairing, b, c].join(','))).toEqual([pairing, b, c]);
  expect(tableSeats(TABLE + [pairing, b].join(','))).toEqual([pairing, b]);
  for (const bad of [[pairing], [b, b], [c, 'share.' + body], [c, b, pairing, c], [c, 'invalid']]) {
    expect(tableSeats(TABLE + bad.join(','))).toBeNull();
  }
});
