import {browserSupportsWebAuthn, startAuthentication, startRegistration} from '@simplewebauthn/browser';
import {duringCritical} from './critical';
import type {PublicKeyCredentialCreationOptionsJSON, PublicKeyCredentialRequestOptionsJSON} from '@simplewebauthn/browser';

// One adapter for all passkey flows. @simplewebauthn/browser converts the JSON options of the server and serializes the
// credential, falling back where PublicKeyCredential.parse*OptionsFromJSON() is not available.

export const passkeysSupported = () => browserSupportsWebAuthn();

/** RP ID of this environment: the PWA host unless configured at build time (must match BALILLA_RP_ID on the Worker). */
export const rpId = (): string => (import.meta.env.VITE_RP_ID as string | undefined) || location.hostname;

export async function createPasskey(options: unknown) {
  return duringCritical('passkey', () => startRegistration({optionsJSON: options as PublicKeyCredentialCreationOptionsJSON}));
}

export async function usePasskey(options: unknown) {
  return duringCritical('passkey', () => startAuthentication({optionsJSON: options as PublicKeyCredentialRequestOptionsJSON}));
}

/** Signature of a match declaration: options built from the server challenge, the RP ID and required user verification. */
export async function signChallenge(challenge: string) {
  return duringCritical('firma', () => startAuthentication({optionsJSON: {challenge, rpId: rpId(), userVerification: 'required', timeout: 120_000, allowCredentials: []}}));
}
