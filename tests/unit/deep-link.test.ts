import {describe, expect, it} from 'vitest';
import {parseDeepLink} from '../../src/native/deep-link';

const body = 'A'.repeat(42) + 'A';

describe('parseDeepLink', () => {
  it('maps each host to its token kind and screen', () => {
    expect(parseDeepLink(`balilla://invito?t=pairing.${body}`)).toEqual({kind: 'pairing', route: 'invite', token: `pairing.${body}`});
    expect(parseDeepLink(`balilla://dispositivo?t=transfer.${body}`)).toEqual({kind: 'transfer', route: 'device', token: `transfer.${body}`});
    expect(parseDeepLink(`balilla://condiviso/?t=share.${body}`)).toEqual({kind: 'share', route: 'shared', token: `share.${body}`});
    expect(parseDeepLink(`balilla://invito?t=pairing.${encodeURIComponent(body)}`)?.token).toBe(`pairing.${body}`);
  });
  it('refuses other schemes, unknown hosts, a token of another kind and malformed tokens', () => {
    expect(parseDeepLink(`https://matiz311.github.io/FrontEndBalilla/invito/#pairing.${body}`)).toBeNull();
    expect(parseDeepLink(`balilla://profilo?t=pairing.${body}`)).toBeNull();
    expect(parseDeepLink(`balilla://invito?t=share.${body}`)).toBeNull();
    expect(parseDeepLink(`balilla://invito?t=pairing.short`)).toBeNull();
    expect(parseDeepLink('balilla://invito')).toBeNull();
  });
});

describe('link di una notifica (partita da confermare)', () => {
  it('apre solo partite con identificativo valido', async () => {
    const {parseMatchLink} = await import('../../src/native/deep-link');
    expect(parseMatchLink('balilla://partita?id=abc_DEF-123')).toBe('abc_DEF-123');
    expect(parseMatchLink('balilla://partita/?id=m1')).toBe('m1');
    expect(parseMatchLink('balilla://partita?id=../x')).toBeNull();
    expect(parseMatchLink('balilla://invito?id=m1')).toBeNull();
    expect(parseMatchLink('https://x/partita?id=m1')).toBeNull();
  });
});

describe('link di una notifica (invito)', () => {
  it('riconosce balilla://gioca', async () => {
    const {isPlayLink} = await import('../../src/native/deep-link');
    expect(['balilla://gioca', 'balilla://gioca/', 'balilla://gioca?x=1', 'https://x/gioca'].map(isPlayLink)).toEqual([true, true, false, false]);
  });
});

describe('link di una notifica (richiesta di amicizia)', () => {
  it('riconosce balilla://amici', async () => {
    const {isFriendsLink} = await import('../../src/native/deep-link');
    expect(isFriendsLink('balilla://amici')).toBe(true);
    expect(isFriendsLink('balilla://amici/')).toBe(true);
    expect(isFriendsLink('balilla://amici?x=1')).toBe(false);
    expect(isFriendsLink('https://x/amici')).toBe(false);
  });
});
