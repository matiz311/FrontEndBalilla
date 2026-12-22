import {describe, expect, it} from 'vitest';
import {ApiError, createApi} from '../../src/lib/api';

function fake(status: number, body: unknown, seen: Array<{url: string; init: RequestInit}>) {
  return createApi({base: '/v1', timeoutMs: 1000, fetch: (async (url: string, init: RequestInit) => {
    seen.push({url, init});
    return new Response(body === undefined ? null : JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}});
  }) as unknown as typeof fetch});
}

describe('api client', () => {
  it('sends JSON with {} for empty POST bodies and the session bearer', async () => {
    const seen: Array<{url: string; init: RequestInit}> = [];
    await fake(200, {status: 'revoked'}, seen).logout('session.x');
    const {url, init} = seen[0]!;
    expect(url).toBe('/v1/auth/logout');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{}');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer session.x');
  });

  it('passes the cursor and limit as query parameters only when present', async () => {
    const seen: Array<{url: string; init: RequestInit}> = [];
    const api = fake(200, {items: [], nextCursor: null}, seen);
    await api.myMatches('session.x');
    await api.leaderboard('session.x', 'abc', 50);
    expect(seen.map(s => s.url)).toEqual(['/v1/me/matches', '/v1/leaderboard?cursor=abc&limit=50']);
    expect(seen[0]!.init.body).toBeUndefined();
  });

  it('exposes status and error.code, and status 0 on network failure', async () => {
    await expect(fake(409, {error: {code: 'state_conflict'}}, []).contest('session.x', 'm1'))
      .rejects.toMatchObject({status: 409, code: 'state_conflict'});
    const offline = createApi({base: '/v1', timeoutMs: 1000, fetch: (async () => { throw new TypeError('offline'); }) as unknown as typeof fetch});
    const e = await offline.loginOptions().catch(x => x);
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).network).toBe(true);
  });

  it('sends the share token as bearer for shared views', async () => {
    const seen: Array<{url: string; init: RequestInit}> = [];
    await fake(200, {scope: 'leaderboard', ownerAlias: null, items: [], nextCursor: null}, seen).readShared('share.y');
    expect((seen[0]!.init.headers as Record<string, string>).Authorization).toBe('Bearer share.y');
  });
});

import {errorMessage} from '../../src/lib/errors';

describe('passkey errors of the Android app', () => {
  it('maps the DOM error name in code and shows unknown native errors', () => {
    const native = (code: string, message: string) => Object.assign(new Error(message), {code});
    expect(errorMessage(native('NotAllowedError', 'Passkey registration was cancelled.'))).toMatch(/annullata/);
    expect(errorMessage(native('UnknownError', 'Unable to create key'))).toBe('Passkey non creata o non usata da Android (UnknownError: Unable to create key).');
    expect(errorMessage(new Error('x'))).toBe('Operazione non riuscita. Riprova.');
  });
});
