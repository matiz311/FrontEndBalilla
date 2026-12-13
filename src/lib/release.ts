declare const __APP_VERSION__: string;
declare const __BUILD_ID__: string;
declare const __BUILT_AT__: number;
declare const __API_VERSION__: string;

/** The build running in this page. */
export const installed = {version: __APP_VERSION__, buildId: __BUILD_ID__, builtAt: __BUILT_AT__, api: __API_VERSION__};

/** Public metadata of a deployed build, as served by /version.json. */
export interface ReleaseInfo {
  version: string; buildId: string; builtAt: number; commit: string | null; api: string; compatibleBackend: string;
  minimumVersion: string; mandatoryReason: string | null;
  changelog: Array<{version: string; date: string | null; items: string[]}>;
}
