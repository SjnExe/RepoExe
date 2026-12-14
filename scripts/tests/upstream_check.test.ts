import { describe, expect, it } from 'bun:test';

import { compareSemver, extractSemver, extractVersionFromTag } from '../cli/upstream_check.ts';

describe('upstream_check', () => {
  it('extractSemver parses standard dotted versions and optional integer-only versions', () => {
    expect(extractSemver('v1.2.3')).toBe('1.2.3');
    expect(extractSemver('44.0')).toBe('44.0');
    expect(extractSemver('17908')).toBeNull();
    expect(extractSemver('17908', true)).toBe('17908');
  });

  it('extractVersionFromTag respects source tag templates and ignores debian tags', () => {
    expect(extractVersionFromTag('upstream/17908', 'upstream/{version}', true)).toBe('17908');
    expect(extractVersionFromTag('upstream/17908', 'upstream/17908', true, '17908')).toBe('17908');
    expect(extractVersionFromTag('debian/11496-2.2', 'upstream/{version}', true)).toBeNull();
    expect(extractVersionFromTag('v1.5.0', 'v{version}')).toBe('1.5.0');
    expect(extractVersionFromTag('1.5.0', 'v{version}')).toBeNull();
    expect(extractVersionFromTag('3.22.35', '{version}')).toBe('3.22.35');
    expect(extractVersionFromTag('v1.2.0-rc1', 'v{version}')).toBeNull();
    expect(extractVersionFromTag('upstream/17909rc1', 'upstream/{version}', true)).toBeNull();
    expect(extractVersionFromTag('upstream/17909-beta1', 'upstream/{version}', true)).toBeNull();
    expect(extractVersionFromTag('upstream/17909', 'upstream/{version}', true)).toBe('17909');
    expect(extractVersionFromTag('debian/1.2-1')).toBeNull();
  });

  it('compareSemver orders both dotted and integer versions', () => {
    expect(compareSemver('17909', '17908')).toBeGreaterThan(0);
    expect(compareSemver('17908', '17908')).toBe(0);
    expect(compareSemver('2.18', '2.9')).toBeGreaterThan(0);
  });
});
