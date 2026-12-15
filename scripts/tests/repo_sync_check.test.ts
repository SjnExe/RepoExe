import { describe, expect, test } from 'bun:test';

import {
  findRepoDrift,
  formatDriftMarkdown,
  getExpectedArchitectures,
  parsePackagesIndex,
  parsePackagesIndexByArch,
  parseReleaseComponents,
  resolveAptBaseUrl,
} from '../cli/repo_sync_check.ts';

describe('repo_sync_check', () => {
  test('parsePackagesIndex parses stanzas and retains highest version per package', () => {
    const raw = [
      'Package: foo',
      'Version: 1.0.0',
      'Architecture: aarch64',
      '',
      'Package: foo',
      'Version: 1.0.1-1',
      'Architecture: aarch64',
      '',
      'Package: bar',
      'Version: 2.0~rc1',
      'Architecture: all',
      '',
    ].join('\n');

    const map = parsePackagesIndex(raw);
    expect(map.get('foo')).toBe('1.0.1-1');
    expect(map.get('bar')).toBe('2.0~rc1');
  });

  test('getExpectedArchitectures expands all and normalizes arch aliases', () => {
    expect(getExpectedArchitectures({ arch: 'all' })).toEqual(['aarch64', 'arm', 'i686', 'x86_64']);
    expect(getExpectedArchitectures({ arches: ['arm64', 'amd64'] })).toEqual(['aarch64', 'x86_64']);
  });

  test('findRepoDrift flags missing and outdated packages without false positives', () => {
    const recipes = [
      { name: 'synced', version: '1.2.3', revision: 1, arches: ['aarch64', 'x86_64'] },
      { name: 'outdated', version: '2.18', revision: 0, arches: ['aarch64'] },
      { name: 'missing', version: '0.5.0', revision: 0, arches: ['arm', 'i686'] },
    ];
    const published = {
      aarch64: new Map([
        ['synced', '1.2.3-1'],
        ['outdated', '2.9-1'],
      ]),
      arm: new Map<string, string>(),
      x86_64: new Map([['synced', '1.2.3-2']]),
      i686: new Map([['missing', '0.5.0']]),
    };

    const drift = findRepoDrift(recipes, published);
    expect(drift).toEqual([
      {
        name: 'missing',
        arch: 'arm',
        expectedVersion: '0.5.0',
        publishedVersion: null,
        status: 'missing',
      },
      {
        name: 'outdated',
        arch: 'aarch64',
        expectedVersion: '2.18',
        publishedVersion: '2.9-1',
        status: 'outdated',
      },
    ]);

    const md = formatDriftMarkdown(drift);
    expect(md).toContain('`missing`');
    expect(md).toContain('arm: _missing_');
    expect(md).toContain('`outdated`');
    expect(md).toContain('aarch64: `2.9-1`');
  });

  test('parseReleaseComponents extracts published components from Release', () => {
    const release = `Origin: RepoExe
Suite: stable
Architectures: aarch64 arm i686 x86_64
Components: gui main
`;
    expect(parseReleaseComponents(release)).toEqual(['gui', 'main']);
    expect(parseReleaseComponents('Origin: RepoExe\n')).toEqual([]);
  });

  test('parsePackagesIndexByArch groups stanzas by architecture and expands all', () => {
    const raw = [
      'Package: foo',
      'Version: 1.0.0',
      'Architecture: aarch64',
      '',
      'Package: foo',
      'Version: 1.0.1-1',
      'Architecture: arm',
      '',
      'Package: shared',
      'Version: 2.0-1',
      'Architecture: all',
      '',
    ].join('\n');

    const byArch = parsePackagesIndexByArch(raw);
    expect(byArch.aarch64.get('foo')).toBe('1.0.0');
    expect(byArch.arm.get('foo')).toBe('1.0.1-1');
    expect(byArch.x86_64.get('foo')).toBeUndefined();
    expect(byArch.aarch64.get('shared')).toBe('2.0-1');
    expect(byArch.x86_64.get('shared')).toBe('2.0-1');
  });

  test('resolveAptBaseUrl derives GitHub Releases URL from owner/repo', () => {
    const prev = process.env.REPOEXE_APT_URL;
    delete process.env.REPOEXE_APT_URL;
    try {
      expect(resolveAptBaseUrl('OrgExe/RepoExe')).toBe(
        'https://github.com/OrgExe/RepoExe/releases/download',
      );
    } finally {
      if (prev !== undefined) {
        process.env.REPOEXE_APT_URL = prev;
      } else {
        delete process.env.REPOEXE_APT_URL;
      }
    }
  });
});
