import {describe, expect, it} from 'vitest';
import {compareSemver} from '../../src/lib/semver';
import {decide, validRelease} from '../../src/lib/updates';
import {parseChangelog} from '../../tools/release-plugin';
import type {ReleaseInfo} from '../../src/lib/release';

const info = (p: Partial<ReleaseInfo>): ReleaseInfo => ({
  version: '0.1.0', buildId: 'b1', builtAt: 0, commit: null, api: 'v1', compatibleBackend: '>=0.1.0 <0.2.0',
  minimumVersion: '0.1.0', mandatoryReason: null, changelog: [], ...p,
});
const installed = {version: '0.1.0', buildId: 'b1', api: 'v1'};

describe('semver', () => {
  it('orders releases and pre-releases', () => {
    expect(compareSemver('0.1.1', '0.1.0')).toBeGreaterThan(0);
    expect(compareSemver('0.2.0', '0.10.0')).toBeLessThan(0);
    expect(compareSemver('1.0.0-rc.1', '1.0.0')).toBeLessThan(0);
    expect(compareSemver('1.0.0-rc.2', '1.0.0-rc.10')).toBeLessThan(0);
    expect(compareSemver('1.0.0', '1.0.0')).toBe(0);
  });
});

describe('update decision', () => {
  it('compares build ids, not versions', () => {
    expect(decide(installed, info({})).kind).toBeNull();
    expect(decide(installed, info({buildId: 'b2'}))).toEqual({kind: 'update', mandatory: false});
  });
  it('detects a rollback by build id even with a lower version', () => {
    expect(decide({...installed, version: '0.1.1'}, info({buildId: 'b0'}))).toEqual({kind: 'rollback', mandatory: false});
  });
  it('is mandatory only below the minimum version or on another API version', () => {
    expect(decide(installed, info({buildId: 'b2', version: '0.2.0', minimumVersion: '0.2.0'})).mandatory).toBe(true);
    expect(decide(installed, info({buildId: 'b2', api: 'v2'})).mandatory).toBe(true);
    expect(decide(installed, info({buildId: 'b2', version: '0.2.0', minimumVersion: '0.1.0'})).mandatory).toBe(false);
  });
  it('validates /version.json', () => {
    expect(validRelease(info({}))).toBe(true);
    expect(validRelease({...info({}), buildId: 'bad id with spaces'})).toBe(false);
    expect(validRelease({...info({}), version: 'latest'})).toBe(false);
    expect(validRelease(null)).toBe(false);
  });
});

describe('public changelog', () => {
  it('keeps release sections and strips links and code marks', () => {
    const md = '# Changelog\n\n## 0.2.0 — 2027-01-10\n- Nuova [classifica](docs/x.md) con `filtri`\n\n## Note interne\n- escluso\n\n## 0.1.0 — candidata\n- Prima versione\n';
    expect(parseChangelog(md)).toEqual([
      {version: '0.2.0', date: '2027-01-10', items: ['Nuova classifica con filtri']},
      {version: '0.1.0', date: 'candidata', items: ['Prima versione']},
    ]);
  });
});
