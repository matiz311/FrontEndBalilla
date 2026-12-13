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
