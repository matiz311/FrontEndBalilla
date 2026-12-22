// Build-time platform settings. The PWA keeps relative URLs; the Android app (VITE_NATIVE=1) runs from a local origin
// inside the WebView and needs absolute ones. Values are fixed at build time, so the web bundle never contains the
// native code paths (they are behind `native` and dynamic imports).

export const native = import.meta.env.VITE_NATIVE === '1';

/** API base: relative on the PWA, absolute (https://<progetto>.pages.dev/v1) in the app. */
export const apiBase = (): string => import.meta.env.VITE_API_BASE || '/v1';

/** Origin written in shared links and QR codes: the public host, never the local origin of the app. */
export const publicOrigin = (): string => import.meta.env.VITE_PUBLIC_ORIGIN || location.origin;

export async function phoneIdentity() {
  if (import.meta.env.VITE_NATIVE !== '1') throw new Error('Accesso rapido disponibile solo su Android');
  return import('../native/identity');
}
