import {describe, expect, it} from 'vitest';
import {validUpdate, versionCode} from '../../src/native/update-info';

const base = {
  schema: 1, version: '0.2.0', versionCode: 200, buildId: '0.2.0+app.1.1.abcdef123456', builtAt: 1, commit: null, api: 'v1',
  compatibleBackend: '>=0.1.0 <0.2.0', minimumVersion: '0.1.0', mandatoryReason: null, changelog: [],
  apk: {url: 'https://github.com/matiz311/FrontEndBalilla/releases/download/app-v0.2.0/balilla-0.2.0.apk', sha256: 'a'.repeat(64), size: 5_000_000},
};

describe('update.json of the Android app', () => {
  it('accepts a release APK of FrontEndBalilla with checksum and size', () => {
    expect(validUpdate(base)).toBe(true);
  });
  it.each([
    ['another host', {apk: {...base.apk, url: 'https://evil.example/balilla.apk'}}],
    ['another repository', {apk: {...base.apk, url: 'https://github.com/other/FrontEndBalilla/releases/download/v1/b.apk'}}],
    ['plain http', {apk: {...base.apk, url: base.apk.url.replace('https', 'http')}}],
    ['bad checksum', {apk: {...base.apk, sha256: 'A'.repeat(64)}}],
    ['missing size', {apk: {...base.apk, size: 0}}],
    ['bad versionCode', {versionCode: 1.5}],
    ['unknown schema', {schema: 2}],
  ])('rejects %s', (_, change) => {
    expect(validUpdate({...base, ...change})).toBe(false);
  });
  it('derives versionCode from SemVer like the Android build', () => {
    expect(versionCode('0.2.0')).toBe(200);
    expect(versionCode('1.10.3')).toBe(11003);
    expect(() => versionCode('0.100.0')).toThrow();
  });
});
