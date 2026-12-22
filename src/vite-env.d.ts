/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** RP ID of the environment; defaults to location.hostname. Must equal BALILLA_RP_ID on the Worker. */
  readonly VITE_RP_ID?: string;
  /** "1" only for isolated PR previews: the app uses the synthetic mock in the tab (src/preview/mock.ts). */
  readonly VITE_BALILLA_PREVIEW?: string;
  /** "1" only for the Android app build (Capacitor): native passkeys, persistent session and APK updates. */
  readonly VITE_NATIVE?: string;
  /** Absolute API base of the app build, for example https://<progetto>.pages.dev/v1. The PWA uses relative /v1. */
  readonly VITE_API_BASE?: string;
  /** Public HTTPS origin used in shared links (QR, invitations) when the app does not run on it. */
  readonly VITE_PUBLIC_ORIGIN?: string;
  /** URL of update.json of the latest FrontEndBalilla release, read by the app to update itself. */
  readonly VITE_UPDATE_URL?: string;
}
