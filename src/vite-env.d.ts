/// <reference types="vite/client" />
interface ImportMetaEnv {
  /** RP ID of the environment; defaults to location.hostname. Must equal BALILLA_RP_ID on the Worker. */
  readonly VITE_RP_ID?: string;
}
