import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  buildAptMetadataContext,
  extractDebArch,
  generateAptMetadata,
  generateFlatAptRepo,
  parseAptPackagesIndex,
} from '../builders/debian.ts';
import {
  auditAptPoolFileCollisions,
  getExactPackageArtifacts,
  getRetainedReleaseAssetFilenames,
  isExternalPackage,
  isRemoteAssetSatisfied,
  prepareSite,
} from '../cli/index_gen.ts';
import { isPackageReleaseTag } from '../cli/prune.ts';
import { DependencyGraph } from '../utils/dag.ts';
import { createRecipe } from './fixtures.ts';

test('getExactPackageArtifacts prevents prefix collision', (): void => {
  const testDir = join(tmpdir(), `repoexe-test-artifacts-${Date.now()}`);
  mkdirSync(testDir, { recursive: true });

  writeFileSync(join(testDir, 'foo_1.0.0_arm64.deb'), '');

  // Sibling packages with matching prefix
  writeFileSync(join(testDir, 'foo-tools_1.0.0_arm64.deb'), '');
  writeFileSync(join(testDir, 'foo-extra_2.0.0_arm64.deb'), '');

  const fooMatches = getExactPackageArtifacts(testDir, 'foo');
  expect(fooMatches.length).toBe(1);
  expect(fooMatches.some((f) => f.includes('foo-tools'))).toBeFalse();
  expect(fooMatches.some((f) => f.includes('foo-extra'))).toBeFalse();

  const fooToolsMatches = getExactPackageArtifacts(testDir, 'foo-tools');
  expect(fooToolsMatches.length).toBe(1);
  expect(fooToolsMatches.every((f) => f.includes('foo-tools'))).toBeTrue();

  rmSync(testDir, { recursive: true, force: true });
});

test('prepareSite dereferences install script and generates tar-clean site', async (): Promise<void> => {
  const testBase = join(tmpdir(), `repoexe-site-test-${Date.now()}`);
  const testSite = join(testBase, 'site');
  const testArt = join(testBase, 'artifacts');
  const testStaging = join(testBase, 'apt_staging');
  const testGpgHome = join(testBase, 'gnupg');
  mkdirSync(testSite, { recursive: true });
  mkdirSync(testArt, { recursive: true });
  mkdirSync(testStaging, { recursive: true });
  mkdirSync(testGpgHome, { recursive: true, mode: 0o700 });

  const oldGpgHome = process.env.GNUPGHOME;
  process.env.GNUPGHOME = testGpgHome;

  try {
    await prepareSite(testSite, testArt, true, testStaging);

    const siteInstall = join(testSite, 'install');
    expect(siteInstall).toBeDefined();

    // Ensure site/install is a concrete regular file, never a dangling relative symlink
    const lstat = lstatSync(siteInstall);
    expect(lstat.isSymbolicLink()).toBeFalse();
    expect(lstat.isFile()).toBeTrue();
    const content = readFileSync(siteInstall, 'utf-8');
    expect(content.length).toBeGreaterThan(0);

    // Tar upload test verification: tar must package site cleanly without exit code 1
    const testTar = join(testBase, 'test_pages.tar.gz');
    const tarRes = spawnSync('tar', ['-czf', testTar, '-C', testSite, '.']);
    expect(tarRes.status).toBe(0);
  } finally {
    if (oldGpgHome !== undefined) {
      process.env.GNUPGHOME = oldGpgHome;
    } else {
      delete process.env.GNUPGHOME;
    }
    rmSync(testBase, { recursive: true, force: true });
  }
});

test('prepareSite parses metadata JSON files without reference errors', async (): Promise<void> => {
  const testBase = join(tmpdir(), `repoexe-site-meta-${Date.now()}`);
  const testSite = join(testBase, 'site');
  const testArt = join(testBase, 'artifacts');
  const testStaging = join(testBase, 'apt_staging');
  mkdirSync(testSite, { recursive: true });
  mkdirSync(testArt, { recursive: true });
  mkdirSync(testStaging, { recursive: true });

  writeFileSync(join(testArt, 'sample_metadata.json'), JSON.stringify({ name: 'sample' }));
  writeFileSync(join(testArt, 'sample_1.0.0_arm64.deb'), '');

  try {
    await prepareSite(testSite, testArt, true, testStaging);
    const metaParsed = JSON.parse(readFileSync(join(testArt, 'sample_metadata.json'), 'utf-8'));
    expect(metaParsed.name).toBe('sample');
    expect(existsSync(join(testSite, 'apt', 'sample_1.0.0_arm64.deb'))).toBeFalse();
  } finally {
    rmSync(testBase, { recursive: true, force: true });
  }
});

test('generateAptMetadata produces relative Filename and filters architectures', (): void => {
  const testDir = join(tmpdir(), `repoexe-apt-meta-${Date.now()}`);
  mkdirSync(testDir, { recursive: true });

  try {
    // Generate mock Packages control file via dummy dpkg-deb simulation or real deb files if present
    // Testing architecture filtering logic directly:
    const arches = ['aarch64', 'x86_64'];
    for (const arch of arches) {
      generateAptMetadata(testDir, 'main', arch);
      const pkgPath = join(testDir, 'dists', 'stable', 'main', `binary-${arch}`, 'Packages');
      expect(existsSync(pkgPath)).toBeTrue();
      expect(existsSync(`${pkgPath}.gz`)).toBeTrue();
      const content = readFileSync(pkgPath, 'utf-8');
      expect(content.includes('https://github.com')).toBeFalse();
    }
  } finally {
    rmSync(testDir, { recursive: true, force: true });
  }
});

test('generateFlatAptRepo emits release-tag Filename paths and omits Components/By-Hash', (): void => {
  const testDir = join(tmpdir(), `repoexe-flat-apt-${Date.now()}`);
  const pkgDir = join(testDir, 'pkg');
  const debPoolDir = join(testDir, 'pool');
  const outDir = join(testDir, 'out');
  mkdirSync(join(pkgDir, 'foo'), { recursive: true });
  mkdirSync(debPoolDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });

  try {
    writeFileSync(
      join(pkgDir, 'foo', 'recipe.ts'),
      `export default {
        name: 'foo',
        version: '1.2.3',
        revision: 0,
        arch: 'aarch64',
        build_system: 'custom',
        description: 'Main foo package',
        subpackages: {
          dev: { name: 'foo-dev', arch: 'all', description: 'Dev headers' },
        },
      };`,
    );

    const makeDeb = (pkg: string, arch: string, file: string) => {
      const stage = join(testDir, `stage-${pkg}`);
      mkdirSync(join(stage, 'DEBIAN'), { recursive: true, mode: 0o755 });
      chmodSync(stage, 0o755);
      chmodSync(join(stage, 'DEBIAN'), 0o755);
      writeFileSync(
        join(stage, 'DEBIAN', 'control'),
        `Package: ${pkg}\nVersion: 1.2.3\nArchitecture: ${arch}\nMaintainer: test\nDescription: test\n`,
      );
      const res = Bun.spawnSync(['dpkg-deb', '-b', stage, join(debPoolDir, file)]);
      expect(res.exitCode).toBe(0);
    };

    makeDeb('foo', 'aarch64', 'foo_1.2.3_aarch64.deb');
    makeDeb('foo-dev', 'all', 'foo-dev_1.2.3_all.deb');

    const ctx = buildAptMetadataContext(debPoolDir, pkgDir);
    const suiteDir = generateFlatAptRepo(outDir, 'main', ctx, false);

    const pkgs = readFileSync(join(suiteDir, 'Packages'), 'utf-8');
    expect(pkgs).toContain('Filename: foo/foo_1.2.3_aarch64.deb');
    expect(pkgs).toContain('Filename: foo/foo-dev_1.2.3_all.deb');

    const rel = readFileSync(join(suiteDir, 'Release'), 'utf-8');
    expect(rel).toContain('Suite: apt-main');
    expect(rel).not.toContain('Components:');
    expect(rel).not.toContain('Acquire-By-Hash:');

    expect(
      isPackageReleaseTag({ tag_name: 'apt-main', assets: [{ name: 'Packages' }] }, pkgDir),
    ).toBeFalse();
    expect(
      isPackageReleaseTag({ tag_name: 'apt-gui', assets: [{ name: 'InRelease' }] }, pkgDir),
    ).toBeFalse();
  } finally {
    rmSync(testDir, { recursive: true, force: true });
  }
});

test('getRetainedReleaseAssetFilenames includes retained child subpackage and pinned parent archives', (): void => {
  const recipe = createRecipe({
    name: 'parent',
    version: '2.0.0',
    revision: 0,
    epoch: 0,
    arch: 'aarch64',
    subpackages: {
      dev: { name: 'parent-dev', include: ['include/**'] },
    },
  });

  const assets = [
    // Current replacement for parent
    { name: 'parent_2.0.0_aarch64.deb' },
    // Current x86_64 parent without child to test that older parent_1.0.0_x86_64 is retained by child pin
    { name: 'parent_2.0.0_x86_64.deb' },
    // Retained older child subpackage on x86_64
    { name: 'parent-dev_1.0.0_x86_64.deb' },
    // Retained pinned parent required by older child
    { name: 'parent_1.0.0_x86_64.deb' },
    // Outdated parent on aarch64 (replaced by 2.0.0)
    { name: 'parent_1.0.0_aarch64.deb' },
    // Unrelated package accidentally in release
    { name: 'unrelated_1.0.0_all.deb' },
  ];

  const retained = getRetainedReleaseAssetFilenames(recipe, assets);
  expect(retained.has('parent_2.0.0_aarch64.deb')).toBeTrue();
  expect(retained.has('parent_2.0.0_x86_64.deb')).toBeTrue();
  expect(retained.has('parent-dev_1.0.0_x86_64.deb')).toBeTrue();
  expect(retained.has('parent_1.0.0_x86_64.deb')).toBeTrue();
  expect(retained.has('parent_1.0.0_aarch64.deb')).toBeFalse();
  expect(retained.has('unrelated_1.0.0_all.deb')).toBeFalse();
});

test('getRetainedReleaseAssetFilenames retains :all child and parent during partial aarch64-only publication', (): void => {
  const recipe = createRecipe({
    name: 'foo',
    version: '2',
    revision: 0,
    epoch: 0,
    arch: 'aarch64',
    subpackages: {
      doc: {
        name: 'foo-doc',
        arch: 'all',
        include: ['share/doc/**'],
      },
    },
  });

  const assets = [
    // Pre-existing release contains arm parent and older all child
    { name: 'foo_1_arm.deb' },
    { name: 'foo-doc_1_all.deb' },
    // Only aarch64 build succeeds and publishes version 2 parent and all child
    { name: 'foo_2_aarch64.deb' },
    { name: 'foo-doc_2_all.deb' },
  ];

  const retained = getRetainedReleaseAssetFilenames(recipe, assets);
  // Both current aarch64 artifacts and retained older arm/all pair must be retained
  expect(retained.has('foo_2_aarch64.deb')).toBeTrue();
  expect(retained.has('foo-doc_2_all.deb')).toBeTrue();
  expect(retained.has('foo_1_arm.deb')).toBeTrue();
  expect(retained.has('foo-doc_1_all.deb')).toBeTrue();
});

test('Thread #8: getRetainedReleaseAssetFilenames requires published ownership metadata for historical archives', (): void => {
  const otherRecipe = createRecipe({ name: 'other', version: '1', arch: 'aarch64' });
  const clientRecipe = createRecipe({
    name: 'client',
    version: '1',
    arch: 'aarch64',
    deps: ['helper (= 2)'],
  });
  const allRecipes = { other: otherRecipe, client: clientRecipe };

  // Without published ownership metadata, unrelated helper_1 and helper_2 are NOT admitted
  const unownedAssets = [
    { name: 'other_1_aarch64.deb' },
    { name: 'helper_1_aarch64.deb' },
    { name: 'helper_2_aarch64.deb' },
  ];
  const retainedNoOwner = getRetainedReleaseAssetFilenames(otherRecipe, unownedAssets, allRecipes);
  expect(retainedNoOwner.has('helper_1_aarch64.deb')).toBeFalse();
  expect(retainedNoOwner.has('helper_2_aarch64.deb')).toBeFalse();

  // With published ownership metadata, compatible historical child helper_2 is admitted while incompatible helper_1 is not
  const ownerBody = JSON.stringify({
    managed_by: 'repoexe',
    name: 'other',
    owned_packages: ['other', 'helper'],
  });
  const retainedOwned = getRetainedReleaseAssetFilenames(
    otherRecipe,
    unownedAssets,
    allRecipes,
    ownerBody,
  );
  expect(retainedOwned.has('helper_2_aarch64.deb')).toBeTrue();
  expect(retainedOwned.has('helper_1_aarch64.deb')).toBeFalse();
});

test('Thread #9: prepareSite preserves caller artifactsDir located at siteDir/apt_next', async (): Promise<void> => {
  const testBase = join(process.env.TMPDIR || tmpdir(), `repoexe-aptnext-safe-${Date.now()}`);
  const testSite = join(testBase, 'output');
  const testArt = join(testSite, 'apt_next');
  const testStaging = join(testBase, 'staging');
  mkdirSync(testArt, { recursive: true });
  mkdirSync(testStaging, { recursive: true });
  writeFileSync(join(testArt, 'keep_metadata.json'), '{"name":"keep"}');

  const oldGpgHome = process.env.GNUPGHOME;
  const oldGpgKey = process.env.GPG_PRIVATE_KEY;
  const oldReqSigning = process.env.REQUIRE_APT_SIGNING;
  const fakeGpgHome = join(testBase, '.gnupg');
  mkdirSync(fakeGpgHome, { recursive: true, mode: 0o700 });
  process.env.GNUPGHOME = fakeGpgHome;
  delete process.env.GPG_PRIVATE_KEY;
  delete process.env.REQUIRE_APT_SIGNING;

  try {
    await prepareSite(testSite, testArt, true, testStaging);
    expect(existsSync(join(testArt, 'keep_metadata.json'))).toBeTrue();
  } finally {
    if (oldReqSigning !== undefined) {
      process.env.REQUIRE_APT_SIGNING = oldReqSigning;
    } else {
      delete process.env.REQUIRE_APT_SIGNING;
    }
    if (oldGpgHome !== undefined) {
      process.env.GNUPGHOME = oldGpgHome;
    } else {
      delete process.env.GNUPGHOME;
    }
    if (oldGpgKey !== undefined) {
      process.env.GPG_PRIVATE_KEY = oldGpgKey;
    } else {
      delete process.env.GPG_PRIVATE_KEY;
    }
    rmSync(testBase, { recursive: true, force: true });
  }
});

test('Thread #3: isExternalPackage identifies external packages vs repository targets', (): void => {
  const tmpInventoryDir = mkdtempSync(join(tmpdir(), 'test-pkg-inventory-'));
  const tmpPkgDir = join(tmpInventoryDir, 'pkg');
  mkdirSync(join(tmpPkgDir, 'direct-pkg'), { recursive: true });
  writeFileSync(
    join(tmpPkgDir, 'direct-pkg', 'recipe.ts'),
    `export default { name: 'direct-pkg', version: '1.0' };\n`,
  );

  mkdirSync(join(tmpPkgDir, 'parent-pkg'), { recursive: true });
  writeFileSync(
    join(tmpPkgDir, 'parent-pkg', 'recipe.ts'),
    `export default {
      name: 'parent-pkg',
      version: '1.0',
      subpackages: {
        'child-subpkg': { name: 'child-subpkg' }
      }
    };\n`,
  );

  mkdirSync(join(tmpPkgDir, 'provider-pkg'), { recursive: true });
  writeFileSync(
    join(tmpPkgDir, 'provider-pkg', 'recipe.ts'),
    `export default {
      name: 'provider-pkg',
      version: '1.0',
      provides: ['virtual-feature']
    };\n`,
  );

  try {
    const dag = new DependencyGraph(tmpPkgDir);
    // Direct package in inventory -> internal
    expect(isExternalPackage('direct-pkg', dag, tmpInventoryDir)).toBeFalse();
    // Subpackage in inventory -> internal
    expect(isExternalPackage('child-subpkg', dag, tmpInventoryDir)).toBeFalse();
    // Virtual provider in inventory -> internal
    expect(isExternalPackage('virtual-feature', dag, tmpInventoryDir)).toBeFalse();
    // Absent package not in inventory -> external
    expect(isExternalPackage('absent-pkg', dag, tmpInventoryDir)).toBeTrue();
  } finally {
    rmSync(tmpInventoryDir, { recursive: true, force: true });
  }
});

test('isRemoteAssetSatisfied honors explicit architecture qualifiers', (): void => {
  const tmpInventoryDir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'test-explicit-arch-'));
  const tmpPkgDir = join(tmpInventoryDir, 'pkg');
  mkdirSync(join(tmpPkgDir, 'libsdk'), { recursive: true });
  writeFileSync(
    join(tmpPkgDir, 'libsdk', 'recipe.ts'),
    `export default { name: 'libsdk', version: '2.0', arches: ['arm', 'x86_64'] };\n`,
  );

  try {
    const dag = new DependencyGraph(tmpPkgDir);
    const mockGetAssets = (_tag: string): Array<{ name: string }> => [
      { name: 'libsdk_2.0_arm.deb' },
      { name: 'libsdk_2.0_x86_64.deb' },
    ];

    // Explicit :arm qualifier matches arm asset even when consumer arch is x86_64
    const satisfiedArm = isRemoteAssetSatisfied(
      { name: 'libsdk:arm', multiArch: 'arm' },
      'x86_64',
      dag,
      mockGetAssets,
      tmpInventoryDir,
    );
    expect(satisfiedArm).toBeTrue();

    // Explicit :i686 qualifier fails when only arm and x86_64 exist
    const unsatisfiedI686 = isRemoteAssetSatisfied(
      { name: 'libsdk:i686', multiArch: 'i686' },
      'x86_64',
      dag,
      mockGetAssets,
      tmpInventoryDir,
    );
    expect(unsatisfiedI686).toBeFalse();
  } finally {
    rmSync(tmpInventoryDir, { recursive: true, force: true });
  }
});

test('auditAptPoolFileCollisions detects overlapping files without Replaces/Conflicts/Breaks', (): void => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'test-pool-collision-'));
  const makeDeb = (pkg: string, filePath: string, extraCtrl: string = ''): string => {
    const root = join(tmpDir, `root-${pkg}`);
    mkdirSync(join(root, 'DEBIAN'), { recursive: true });
    chmodSync(root, 0o755);
    chmodSync(join(root, 'DEBIAN'), 0o755);
    writeFileSync(
      join(root, 'DEBIAN', 'control'),
      `Package: ${pkg}\nVersion: 1.0\nArchitecture: aarch64\nMaintainer: Test <t@example.com>\nDescription: test\n${extraCtrl}`,
    );
    chmodSync(join(root, 'DEBIAN', 'control'), 0o644);
    const full = join(root, 'data', 'data', 'com.termux', 'files', 'usr', filePath);
    mkdirSync(join(full, '..'), { recursive: true });
    writeFileSync(full, pkg);
    const outName = `${pkg}_1.0_aarch64.deb`;
    const res = spawnSync('dpkg-deb', ['-b', root, join(tmpDir, outName)]);
    if (res.status !== 0) {
      throw new Error(`dpkg-deb failed: ${res.stderr?.toString()}`);
    }
    return outName;
  };

  try {
    const debA = makeDeb('alpha', 'bin/shared-bin');
    const debB = makeDeb('beta', 'bin/shared-bin');
    const debC = makeDeb('gamma', 'bin/shared-bin', 'Conflicts: alpha\n');

    const collisions = auditAptPoolFileCollisions(tmpDir, [debA, debB]);
    expect(collisions.length).toBe(1);
    expect(collisions[0]).toContain('bin/shared-bin');

    const allowed = auditAptPoolFileCollisions(tmpDir, [debA, debC]);
    expect(allowed).toEqual([]);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('parseAptPackagesIndex extracts control stanzas and checksums without Filename/Size/hashes', (): void => {
  const packagesText = [
    'Package: performous',
    'Version: 1.3.1-3',
    'Architecture: aarch64',
    'Maintainer: @SjnExe',
    'Description: Karaoke game',
    ' Multi-line description',
    'Filename: performous/performous_1.3.1-3_aarch64.deb',
    'Size: 54522704',
    'MD5sum: deadbeef',
    'SHA256: cafebabe',
    '',
    '',
  ].join('\n');

  const parsed = parseAptPackagesIndex(packagesText);
  expect(parsed.size).toBe(1);
  const entry = parsed.get('performous_1.3.1-3_aarch64.deb');
  expect(entry).toBeDefined();
  expect(entry?.size).toBe(54522704);
  expect(entry?.md5).toBe('deadbeef');
  expect(entry?.sha256).toBe('cafebabe');
  expect(entry?.controlInfo).toContain('Multi-line description');
  expect(entry?.controlInfo).not.toContain('Filename:');
  expect(entry?.controlInfo).not.toContain('SHA256:');
});

test('buildAptMetadataContext deduplicates superseded deb versions and supports precomputed entries', (): void => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'test-apt-dedup-'));
  const debPoolDir = join(tmpDir, 'pool');
  const pkgDir = join(tmpDir, 'pkg');
  const outDir = join(tmpDir, 'out');
  mkdirSync(debPoolDir, { recursive: true });
  mkdirSync(join(pkgDir, 'foo'), { recursive: true });
  mkdirSync(join(pkgDir, 'bar'), { recursive: true });
  mkdirSync(outDir, { recursive: true });

  writeFileSync(
    join(pkgDir, 'foo', 'recipe.ts'),
    `export default { name: 'foo', version: '1.3.1', revision: 3, component: 'gui', arches: ['aarch64'], description: 'Foo', license: 'MIT', homepage: 'https://example.com' };`,
  );
  writeFileSync(
    join(pkgDir, 'bar', 'recipe.ts'),
    `export default { name: 'bar', version: '2.0.0', revision: 1, component: 'gui', arches: ['aarch64'], description: 'Bar', license: 'MIT', homepage: 'https://example.com' };`,
  );

  const buildDeb = (version: string): void => {
    const root = join(tmpDir, `root-foo-${version}`);
    mkdirSync(join(root, 'DEBIAN'), { recursive: true });
    chmodSync(root, 0o755);
    chmodSync(join(root, 'DEBIAN'), 0o755);
    writeFileSync(
      join(root, 'DEBIAN', 'control'),
      `Package: foo\nVersion: ${version}\nArchitecture: aarch64\nMaintainer: Test <t@example.com>\nDescription: Foo\n`,
    );
    chmodSync(join(root, 'DEBIAN', 'control'), 0o644);
    const res = spawnSync('dpkg-deb', ['-b', root, join(debPoolDir, `foo_${version}_aarch64.deb`)]);
    if (res.status !== 0) {
      throw new Error(`dpkg-deb failed: ${res.stderr?.toString()}`);
    }
  };

  try {
    buildDeb('1.3.1-1');
    buildDeb('1.3.1-3');

    const precomputed = [
      {
        debName: 'bar_2.0.0-1_aarch64.deb',
        controlInfo:
          'Package: bar\nVersion: 2.0.0-1\nArchitecture: aarch64\nMaintainer: Test <t@example.com>\nDescription: Bar',
        size: 12345,
        md5: '0123456789abcdef0123456789abcdef',
        sha256: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      },
    ];

    const ctx = buildAptMetadataContext(debPoolDir, pkgDir, precomputed);
    const suiteDir = generateFlatAptRepo(outDir, 'gui', ctx, false);
    const packagesText = readFileSync(join(suiteDir, 'Packages'), 'utf-8');

    expect(packagesText).toContain('Filename: foo/foo_1.3.1-3_aarch64.deb');
    expect(packagesText).not.toContain('foo_1.3.1-1_aarch64.deb');
    expect(packagesText).toContain('Filename: bar/bar_2.0.0-1_aarch64.deb');
    expect(packagesText).toContain('Size: 12345');
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});
