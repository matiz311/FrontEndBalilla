import {describe, expect, it} from 'vitest';
// The request builder of the native plugin, the same code that runs in the Android app.
import {createNativeRequest} from '@capgo/capacitor-passkey/dist/esm/webauthn.js';
import {nativeGetOptions} from '../../src/lib/webauthn';

describe('native passkey requests', () => {
  it('an assertion (login or signature) is built as an authentication request', () => {
    const publicKey = {challenge: 'Y2hhbGxlbmdl', rpId: 'balilla.test', userVerification: 'required', timeout: 120000, allowCredentials: []};
    const request = createNativeRequest(nativeGetOptions(publicKey) as never) as {requestJson: string};
    const json = JSON.parse(request.requestJson);
    expect(json.rpId).toBe('balilla.test');
    expect(json.challenge).toBe('Y2hhbGxlbmdl');
    expect(json.rp).toBeUndefined();
  });
  it('without mediation the plugin would treat it as a registration and fail', () => {
    expect(() => createNativeRequest({publicKey: {challenge: 'x', rpId: 'balilla.test'}} as never)).toThrow();
  });
});
