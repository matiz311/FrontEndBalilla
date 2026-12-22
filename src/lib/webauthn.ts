import {browserSupportsWebAuthn, startAuthentication, startRegistration} from '@simplewebauthn/browser';
import {duringCritical} from './critical';
import {native} from './platform';
import type {PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON} from '@simplewebauthn/browser';

// One adapter for all passkey flows. In the browser, @simplewebauthn/browser converts the JSON options of the server and
// serializes the credential. In the Android app the WebView has no WebAuthn: the native Credential Manager is reached
// through @capgo/capacitor-passkey, which takes and returns the same JSON. Android then signs clientDataJSON with the
// origin android:apk-key-hash:<signing certificate>, accepted by the Worker through BALILLA_APP_ORIGINS.

// Literal env check so that the web build drops the plugin entirely (dead code after the build-time replacement).
const nativePasskey = async () => {
  if (import.meta.env.VITE_NATIVE !== '1') throw new Error('native passkeys unavailable');
  return (await import('@capgo/capacitor-passkey')).CapacitorPasskey;
};

export const passkeysSupported = () => native || browserSupportsWebAuthn();

/**
 * Options of a native assertion (login, declaration signature, approvals). @capgo/capacitor-passkey tells an
 * assertion from a registration by the presence of `mediation`: without it the request is built as a creation and
 * fails before reaching Android. Exported for the regression test.
 */
export const nativeGetOptions = (publicKey: unknown) => ({publicKey: publicKey as never, mediation: 'optional'});

/** RP ID of this environment: the PWA host unless configured at build time (must match BALILLA_RP_ID on the Worker). */
export const rpId = (): string => (import.meta.env.VITE_RP_ID as string | undefined) || location.hostname;

export async function createPasskey(options: unknown) {
  return duringCritical('passkey', async () => native
    ? (await nativePasskey()).createCredential({publicKey: options as never})
    : startRegistration({optionsJSON: options as PublicKeyCredentialCreationOptionsJSON}));
}

export async function usePasskey(options: unknown) {
  return duringCritical('passkey', async () => native
    ? (await nativePasskey()).getCredential(nativeGetOptions(options))
    : startAuthentication({optionsJSON: options as PublicKeyCredentialRequestOptionsJSON}));
}

/** Signature of a match declaration: options built from the server challenge, the RP ID and required user verification. */
export async function signChallenge(challenge: string) {
  const optionsJSON: PublicKeyCredentialRequestOptionsJSON = {challenge, rpId: rpId(), userVerification: 'required', timeout: 120_000, allowCredentials: []};
  return duringCritical('firma', async () => native
    ? (await nativePasskey()).getCredential(nativeGetOptions(optionsJSON))
    : startAuthentication({optionsJSON}));
}
