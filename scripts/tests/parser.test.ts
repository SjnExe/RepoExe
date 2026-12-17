import { expect, test } from 'bun:test';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { normalizeRecipe, parseRecipe } from '../core/parser.ts';

test('parseRecipe parses aisleriot correctly', () => {
  const recipe = parseRecipe('pkg/aisleriot');
  expect(recipe.name).toBe('aisleriot');
  expect(recipe.version).toBe('3.22.35');
  expect(recipe.arch).toBe('aarch64');
  expect(recipe.formats).toEqual(['apt']);
  expect(recipe.build_deps).toContain('gtk3');
  expect(recipe.state_hash).toBeDefined();
  expect(recipe.state_hash.length).toBe(16);
});

test('parseRecipe parses repoexe correctly', () => {
  const recipe = parseRecipe('pkg/repoexe');
  expect(recipe.name).toBe('repoexe');
  expect(recipe.version).toBe('1.0.0');
  expect(recipe.arch).toBe('all');
  expect(recipe.state_hash).toBeDefined();
});

test('computeStateHash produces deterministic output', () => {
  const r1 = parseRecipe('pkg/repoexe');
  const r2 = parseRecipe('pkg/repoexe');
  expect(r1.state_hash).toBe(r2.state_hash);
});

test('parseRecipe supports maintainer and uploaders parsing', () => {
  const recipe = parseRecipe('pkg/aisleriot');
  expect(recipe.maintainer).toBe('@SjnExe');
  expect(Array.isArray(recipe.uploaders)).toBe(true);
});

test('parseRecipe normalizes uploaders array and string formats', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'recipe-test-'));
  try {
    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'uploader-test',
        version: '1.0.0',
        maintainer: '@SjnExe <sjnexe@example.com>',
        uploaders: ['@co-maintainer1', 'Helper <helper@example.com>']
      };`,
    );
    const r1 = parseRecipe(tmp);
    expect(r1.maintainer).toBe('@SjnExe <sjnexe@example.com>');
    expect(r1.uploaders).toEqual(['@co-maintainer1', 'Helper <helper@example.com>']);

    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'uploader-test-str',
        version: '1.0.0',
        maintainer: '@SjnExe',
        uploaders: '@co1, @co2, Helper <helper@example.com>'
      };`,
    );
    const r2 = parseRecipe(tmp);
    expect(r2.maintainer).toBe('@SjnExe');
    expect(r2.uploaders).toEqual(['@co1', '@co2', 'Helper <helper@example.com>']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('parseRecipe applies heavy_build resource defaults when unspecified', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'heavy-test-'));
  try {
    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'heavy-test',
        version: '1.0.0',
        heavy_build: true,
      };`,
    );
    const r1 = parseRecipe(tmp);
    expect(r1.resources.zram).toBe(16);
    expect(r1.resources.swap).toBe(16);
    expect(r1.resources.free_space).toBe(true);
    expect(r1.resources.tmpfs).toBe(0);

    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'heavy-override',
        version: '1.0.0',
        heavy_build: true,
        resources: { swap: 0, tmpfs: 2 }
      };`,
    );
    const r2 = parseRecipe(tmp);
    expect(r2.resources.zram).toBe(16);
    expect(r2.resources.swap).toBe(0);
    expect(r2.resources.free_space).toBe(true);
    expect(r2.resources.tmpfs).toBe(2);

    writeFileSync(
      join(tmp, 'recipe.ts'),
      `import { defineRecipe } from '${join(process.cwd(), 'scripts/core/types.ts')}';
export default defineRecipe({
        name: 'heavy-define-recipe',
        version: '1.0.0',
        heavy_build: true,
      });`,
    );
    const r3 = parseRecipe(tmp);
    expect(r3.resources.zram).toBe(16);
    expect(r3.resources.swap).toBe(16);
    expect(r3.resources.free_space).toBe(true);
    expect(r3.resources.tmpfs).toBe(0);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('parseRecipe defaults cache to false unless explicitly specified', (): void => {
  const rRepoexe = parseRecipe('pkg/repoexe');
  expect(rRepoexe.cache).toBe(false);

  const tmp = mkdtempSync(join(tmpdir(), 'cache-test-'));
  try {
    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'heavy-without-cache',
        version: '1.0.0',
        heavy_build: true,
      };`,
    );
    const rHeavy = parseRecipe(tmp);
    expect(rHeavy.cache).toBe(false);

    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'explicit-cache-on',
        version: '1.0.0',
        cache: true,
      };`,
    );
    const r1 = parseRecipe(tmp);
    expect(r1.cache).toBe(true);

    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'explicit-cache-off',
        version: '1.0.0',
        cache: false,
      };`,
    );
    const r2 = parseRecipe(tmp);
    expect(r2.cache).toBe(false);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('parseRecipe throws on invalid object-form subpackage entries', (): void => {
  const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'recipe-subpkg-err-'));
  try {
    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'invalid-subpkg',
        version: '1.0.0',
        subpackages: {
          bad: 42,
        },
      };`,
    );
    expect(() => parseRecipe(tmp)).toThrow(/Invalid subpackage 'bad'/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('parseRecipe throws when subpackage name collides with parent or another subpackage', (): void => {
  const tmp = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'recipe-subpkg-collision-'));
  try {
    // 1. Collides with parent
    writeFileSync(
      join(tmp, 'recipe.ts'),
      `export default {
        name: 'colliding-pkg',
        version: '1.0.0',
        subpackages: {
          child: { name: 'colliding-pkg', include: ['bin/**'] },
        },
      };`,
    );
    expect(() => parseRecipe(tmp)).toThrow(/collides with the parent or another subpackage/);

    // 2. Collides with another subpackage
    writeFileSync(
      join(tmp, 'dup-child.ts'),
      `export default {
        name: 'colliding-pkg',
        version: '1.0.0',
        subpackages: {
          sub1: { name: 'dup-name', include: ['bin/**'] },
          sub2: { name: 'dup-name', include: ['lib/**'] },
        },
      };`,
    );
    expect(() => parseRecipe(join(tmp, 'dup-child.ts'))).toThrow(
      /collides with the parent or another subpackage/,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('normalizeRecipe preserves __proto__ as an internal record key', (): void => {
  const normalized = normalizeRecipe({
    name: 'sample',
    version: '1.0.0',
    subpackages: {
      ['__proto__']: { name: 'sample-tools', include: ['bin/tool'] },
    },
  });

  expect(normalized.subpackages).toBeDefined();
  expect(Object.prototype.hasOwnProperty.call(normalized.subpackages, '__proto__')).toBeTrue();
  expect(normalized.subpackages!['__proto__']?.name).toBe('sample-tools');
});

test('normalizeRecipe canonicalizes arches preserving order and rejects alternatives in Provides', (): void => {
  const normalized = normalizeRecipe({
    name: 'canon-arch',
    version: '1.0.0',
    arches: ['arm64', 'amd64', 'i386'],
    provides: ['sdk-a, sdk-b (= 2)'],
  });
  expect(normalized.arch).toBe('aarch64');
  expect(normalized.arches).toEqual(['aarch64', 'x86_64', 'i686']);

  expect(() =>
    normalizeRecipe({
      name: 'bad-prov-alt',
      version: '1.0.0',
      provides: ['sdk-a | sdk-b'],
    }),
  ).toThrow(/does not permit alternatives/);
});

test('validateProvidesList rejects empty version in versioned Provides', (): void => {
  expect(() =>
    normalizeRecipe({
      name: 'bad-prov-ver',
      version: '1.0.0',
      provides: ['sdk-api (= )'],
    }),
  ).toThrow(/requires a version/);
});

test('normalizeRecipe rejects architecture list mixing all and native targets', (): void => {
  expect(() =>
    normalizeRecipe({
      name: 'bad-mixed-arch',
      version: '1.0.0',
      arches: ['arm', 'all'],
    }),
  ).toThrow(/cannot mix architecture 'all' with native architectures/);
});

test('normalizeSubpkgDef rejects non-array include or files selector', (): void => {
  expect(() =>
    normalizeRecipe({
      name: 'bad-subpkg-include',
      version: '1.0.0',
      subpackages: {
        tool: { include: 'bin/tool' as unknown as string[] },
      },
    }),
  ).toThrow(/must be an array of strings/);

  expect(() =>
    normalizeRecipe({
      name: 'bad-subpkg-files',
      version: '1.0.0',
      subpackages: {
        tool: { files: 'bin/tool' as unknown as string[] },
      },
    }),
  ).toThrow(/must be an array of strings/);
});

test('normalizeSubpkgDef validates and preserves producer_arch', (): void => {
  const normalized = normalizeRecipe({
    name: 'multi-producer',
    version: '1.0.0',
    arches: ['aarch64', 'arm'],
    subpackages: {
      doc: { arch: 'all', producer_arch: 'arm' },
    },
  });
  expect(normalized.subpackages?.doc.producer_arch).toBe('arm');

  expect(() =>
    normalizeRecipe({
      name: 'invalid-producer',
      version: '1.0.0',
      arches: ['aarch64', 'arm'],
      subpackages: {
        doc: { arch: 'all', producer_arch: 'x86_64' },
      },
    }),
  ).toThrow(/not in parent recipe architectures/);

  expect(() =>
    normalizeRecipe({
      name: 'all-parent-native-producer',
      version: '1.0.0',
      arch: 'all',
      subpackages: {
        doc: { arch: 'all', producer_arch: 'arm' },
      },
    }),
  ).toThrow(/has architecture 'all' and cannot designate a native producer architecture/);
});

test('validateProvidesList rejects empty string and blank entries', (): void => {
  expect(() =>
    normalizeRecipe({
      name: 'blank-provides',
      version: '1.0.0',
      provides: [''],
    }),
  ).toThrow(/empty or blank capability is not permitted/);

  expect(() =>
    normalizeRecipe({
      name: 'whitespace-provides',
      version: '1.0.0',
      provides: ['   '],
    }),
  ).toThrow(/empty or blank capability is not permitted/);

  const valid = normalizeRecipe({
    name: 'valid-provides',
    version: '1.0.0',
    provides: ['cap1', 'cap2 (= 1.0)'],
  });
  expect(valid.provides).toEqual(['cap1', 'cap2 (= 1.0)']);
});

test('normalizeRecipe supports array source, sources, and fallback mirrors', (): void => {
  const r1 = normalizeRecipe({
    name: 'mirror-test',
    version: '1.0.0',
    source: ['https://mirror1.example.com/src.tar.gz', 'https://mirror2.example.com/src.tar.gz'],
    mirrors: ['https://backup.example.com/src.tar.gz'],
  });
  expect(r1.source).toBe('https://mirror1.example.com/src.tar.gz');
  expect(r1.sources).toEqual([
    'https://mirror1.example.com/src.tar.gz',
    'https://mirror2.example.com/src.tar.gz',
  ]);
  expect(r1.mirrors).toEqual(['https://backup.example.com/src.tar.gz']);

  const r2 = normalizeRecipe({
    name: 'single-source-test',
    version: '1.0.0',
    source: 'https://primary.example.com/src.tar.gz',
    mirrors: ['https://mirror.example.com/src.tar.gz'],
  });
  expect(r2.source).toBe('https://primary.example.com/src.tar.gz');
  expect(r2.sources).toEqual(['https://primary.example.com/src.tar.gz']);
  expect(r2.mirrors).toEqual(['https://mirror.example.com/src.tar.gz']);
});

test('normalizeRecipe supports auto:static subpackages in array and record formats', (): void => {
  const r = normalizeRecipe({
    name: 'static-test',
    version: '1.0.0',
    subpackages: ['auto:static'],
  });
  expect(r.subpackages?.['static-test-static']).toBeDefined();
  expect(r.subpackages?.['static-test-static'].include).toEqual(['lib/*.a', 'lib/**/*.a']);
});

test('normalizeRecipe sets null for empty source array and expands version and epoch in sources', (): void => {
  const rEmpty = normalizeRecipe({
    name: 'empty-source-test',
    version: '1.0.0',
    source: [],
  });
  expect(rEmpty.source).toBeNull();
  expect(rEmpty.sources).toEqual([]);

  const rEpoch = normalizeRecipe({
    name: 'epoch-source-test',
    version: '2.5.0',
    epoch: 3,
    sources: ['https://example.com/src-{epoch}-{version}.tar.gz'],
    mirrors: ['https://mirror.example.com/src-{epoch}-{version}.tar.gz'],
  });
  expect(rEpoch.sources).toEqual(['https://example.com/src-3-2.5.0.tar.gz']);
  expect(rEpoch.mirrors).toEqual(['https://mirror.example.com/src-3-2.5.0.tar.gz']);
});
