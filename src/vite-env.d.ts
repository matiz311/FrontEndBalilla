/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** RP ID of the environment; defaults to location.hostname. Must equal BALILLA_RP_ID on the Worker. */
  readonly VITE_RP_ID?: string;
  /** "1" only for isolated PR previews: the app uses the synthetic mock in the tab (src/preview/mock.ts). */
  readonly VITE_BALILLA_PREVIEW?: string;
}
