import {validRelease} from '../lib/updates';
import type {ReleaseInfo} from '../lib/release';

/** update.json of a FrontEndBalilla release: the release metadata of version.json plus the signed APK to install. */
export interface AppUpdateInfo extends ReleaseInfo {
  schema: 1;
  versionCode: number;
  apk: {url: string; sha256: string; size: number};
}

const APK_URL = /^https:\/\/github\.com\/matiz311\/FrontEndBalilla\/releases\/download\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\.apk$/;

/** Strict validation: only an APK of the FrontEndBalilla releases, with its SHA-256 and size, is ever installed. */
export function validUpdate(x: unknown): x is AppUpdateInfo {
  const u = x as AppUpdateInfo;
  return validRelease(x) && u.schema === 1 && Number.isSafeInteger(u.versionCode) && u.versionCode > 0 &&
    !!u.apk && typeof u.apk.url === 'string' && APK_URL.test(u.apk.url) &&
    typeof u.apk.sha256 === 'string' && /^[0-9a-f]{64}$/.test(u.apk.sha256) &&
    Number.isSafeInteger(u.apk.size) && u.apk.size > 0 && u.apk.size <= 200 * 1024 * 1024;
}

/** versionCode of a SemVer version, as computed by the Android build: MAJOR*10000 + MINOR*100 + PATCH. */
export function versionCode(version: string): number {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  if (!m) throw new Error('invalid version');
  const [major, minor, patch] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (minor > 99 || patch > 99) throw new Error('version out of range');
  return major * 10000 + minor * 100 + patch;
}
