import { spawnSync } from 'node:child_process';

import type { VersionConstraint } from './dependencies.ts';
import type { PackageRecipe, VersionScheme } from './types.ts';

/** Formats standard Debian deb version string: [epoch:]version[-revision] */
export function formatDebianVersion(
  recipe: Pick<PackageRecipe, 'version'> & Partial<Pick<PackageRecipe, 'epoch' | 'revision'>>,
): string {
  const revision = recipe.revision ?? 0;
  const epoch = recipe.epoch ?? 0;
  const verBody =
    revision > 0 || recipe.version.includes('-') ? `${recipe.version}-${revision}` : recipe.version;
  return epoch > 0 ? `${epoch}:${verBody}` : verBody;
}

/**
 * Formats Debian filename version string (replaces ':' with '_' in filename to avoid filesystem
 * issues)
 */
export function formatDebianFilenameVersion(
  recipe: Pick<PackageRecipe, 'version'> & Partial<Pick<PackageRecipe, 'epoch' | 'revision'>>,
): string {
  const revision = recipe.revision ?? 0;
  const epoch = recipe.epoch ?? 0;
  const verBody =
    revision > 0 || recipe.version.includes('-') ? `${recipe.version}-${revision}` : recipe.version;
  return epoch > 0 ? `${epoch}_${verBody}` : verBody;
}

function order(c: string): number {
  if (!c) {
    return 0;
  }
  if (c >= '0' && c <= '9') {
    return 0;
  }
  if ((c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z')) {
    return c.charCodeAt(0);
  }
  if (c === '~') {
    return -1;
  }
  return c.charCodeAt(0) + 256;
}

function cmpDebianPart(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    while (
      (i < a.length && !(a[i] >= '0' && a[i] <= '9')) ||
      (j < b.length && !(b[j] >= '0' && b[j] <= '9'))
    ) {
      const ac = i < a.length ? a[i] : '';
      const bc = j < b.length ? b[j] : '';
      const ao = order(ac);
      const bo = order(bc);
      if (ao !== bo) {
        return ao - bo;
      }
      if (i < a.length) {
        i++;
      }
      if (j < b.length) {
        j++;
      }
    }
    while (i < a.length && a[i] === '0') {
      i++;
    }
    while (j < b.length && b[j] === '0') {
      j++;
    }
    let aDigits = 0;
    while (i + aDigits < a.length && a[i + aDigits] >= '0' && a[i + aDigits] <= '9') {
      aDigits++;
    }
    let bDigits = 0;
    while (j + bDigits < b.length && b[j + bDigits] >= '0' && b[j + bDigits] <= '9') {
      bDigits++;
    }
    if (aDigits !== bDigits) {
      return aDigits - bDigits;
    }
    while (aDigits > 0) {
      if (a[i] !== b[j]) {
        return a.charCodeAt(i) - b.charCodeAt(j);
      }
      i++;
      j++;
      aDigits--;
      bDigits--;
    }
  }
  return 0;
}

export function compareDebianVersions(a: string, b: string): number {
  if (a === b) {
    return 0;
  }
  if (!a) {
    return -1;
  }
  if (!b) {
    return 1;
  }
  try {
    const res = spawnSync('dpkg', ['--compare-versions', a, 'eq', b]);
    if (res.status === 0) {
      return 0;
    }
    const ltRes = spawnSync('dpkg', ['--compare-versions', a, 'lt', b]);
    if (ltRes.status === 0) {
      return -1;
    }
    if (res.status === 1 && ltRes.status === 1 && !res.error && !ltRes.error) {
      return 1;
    }
  } catch {}

  const parseVer = (v: string): { epoch: number; upstream: string; revision: string } => {
    let epoch = 0;
    let rest = v;
    const colon = v.indexOf(':');
    if (colon !== -1) {
      const epStr = v.slice(0, colon);
      const parsedEp = parseInt(epStr, 10);
      if (!isNaN(parsedEp)) {
        epoch = parsedEp;
      }
      rest = v.slice(colon + 1);
    }
    let upstream = rest;
    let revision = '';
    const lastHyphen = rest.lastIndexOf('-');
    if (lastHyphen !== -1) {
      upstream = rest.slice(0, lastHyphen);
      revision = rest.slice(lastHyphen + 1);
    }
    return { epoch, upstream, revision };
  };

  const pa = parseVer(a);
  const pb = parseVer(b);
  if (pa.epoch !== pb.epoch) {
    return pa.epoch - pb.epoch;
  }
  const cmpUp = cmpDebianPart(pa.upstream, pb.upstream);
  if (cmpUp !== 0) {
    return cmpUp;
  }
  return cmpDebianPart(pa.revision, pb.revision);
}

export function satisfiesVersionConstraint(
  ver: string,
  constraint?: VersionConstraint,
  cache?: Map<string, boolean>,
): boolean {
  if (!constraint || (!constraint.operator && !constraint.version)) {
    return true;
  }
  if (constraint.operator && !constraint.version) {
    return false;
  }
  if (!ver) {
    return false;
  }
  const cacheKey = cache ? `${ver}|${constraint.operator}|${constraint.version}` : undefined;
  if (cacheKey && cache!.has(cacheKey)) {
    return cache!.get(cacheKey)!;
  }

  let result: boolean;
  try {
    const res = spawnSync('dpkg', [
      '--compare-versions',
      ver,
      constraint.operator,
      constraint.version,
    ]);
    if (res.status !== null && !res.error) {
      result = res.status === 0;
    } else {
      const cmp = compareDebianVersions(ver, constraint.version);
      result = evalConstraintCmp(cmp, constraint.operator);
    }
  } catch {
    const cmp = compareDebianVersions(ver, constraint.version);
    result = evalConstraintCmp(cmp, constraint.operator);
  }

  if (cacheKey) {
    cache!.set(cacheKey, result);
  }
  return result;
}

function evalConstraintCmp(cmp: number, operator: string): boolean {
  switch (operator) {
    case '=':
      return cmp === 0;
    case '<<':
      return cmp < 0;
    case '<=':
      return cmp <= 0;
    case '>>':
      return cmp > 0;
    case '>=':
      return cmp >= 0;
    default:
      return false;
  }
}

export function satisfiesAllConstraints(
  ver: string,
  constraints?: VersionConstraint[],
  cache?: Map<string, boolean>,
): boolean {
  if (!constraints || constraints.length === 0) {
    return true;
  }
  return constraints.every((c) => satisfiesVersionConstraint(ver, c, cache));
}

export function compareSemver(a: string, b: string): number {
  const parseParts = (v: string) => {
    const withoutBuild = v.split('+')[0];
    const dashIdx = withoutBuild.indexOf('-');
    let mainStr = withoutBuild;
    let preStr = '';
    if (dashIdx !== -1) {
      mainStr = withoutBuild.slice(0, dashIdx);
      preStr = withoutBuild.slice(dashIdx + 1);
    }
    const num = mainStr.split('.').map((x) => parseInt(x, 10) || 0);
    return { num, pre: preStr };
  };

  const pa = parseParts(a);
  const pb = parseParts(b);
  const maxLen = Math.max(pa.num.length, pb.num.length);
  for (let i = 0; i < maxLen; i++) {
    const na = pa.num[i] || 0;
    const nb = pb.num[i] || 0;
    if (na !== nb) {
      return na - nb;
    }
  }

  if (!pa.pre && pb.pre) {
    return 1;
  }
  if (pa.pre && !pb.pre) {
    return -1;
  }
  if (!pa.pre && !pb.pre) {
    return 0;
  }

  const preA = pa.pre.split('.');
  const preB = pb.pre.split('.');
  const preLen = Math.max(preA.length, preB.length);

  for (let i = 0; i < preLen; i++) {
    const partA = preA[i];
    const partB = preB[i];
    if (partA === undefined) {
      return -1;
    }
    if (partB === undefined) {
      return 1;
    }
    if (partA === partB) {
      continue;
    }

    const isNumA = /^\d+$/.test(partA);
    const isNumB = /^\d+$/.test(partB);

    if (isNumA && isNumB) {
      const diff = parseInt(partA, 10) - parseInt(partB, 10);
      if (diff !== 0) {
        return diff;
      }
    } else if (isNumA && !isNumB) {
      return -1;
    } else if (!isNumA && isNumB) {
      return 1;
    } else {
      const cmp = partA.localeCompare(partB);
      if (cmp !== 0) {
        return cmp;
      }
    }
  }

  return 0;
}

export function comparePep440(a: string, b: string): number {
  const parsePep = (v: string) => {
    const localSplit = v.split('+')[0].trim();
    const epochMatch = localSplit.match(/^(\d+)!(.*)$/);
    const epoch = epochMatch ? parseInt(epochMatch[1], 10) : 0;
    const rest = epochMatch ? epochMatch[2] : localSplit;
    const m = rest.match(
      /^(\d+(?:\.\d+)*)(?:[-._]?(a|alpha|b|beta|rc|c|pre|preview)(\d*))?(?:[-._]?post(\d*))?(?:[-._]?dev(\d*))?$/i,
    );
    if (!m) {
      return null;
    }
    const release = m[1].split('.').map((n) => parseInt(n, 10) || 0);
    const preTagRaw = (m[2] || '').toLowerCase();
    const preTag =
      preTagRaw === 'alpha' || preTagRaw === 'a'
        ? 1
        : preTagRaw === 'beta' || preTagRaw === 'b'
          ? 2
          : preTagRaw
            ? 3
            : 4; // final > rc > b > a
    const preNum = m[3] ? parseInt(m[3], 10) : 0;
    const hasPost = m[4] !== undefined;
    const postNum = m[4] ? parseInt(m[4], 10) : 0;
    const hasDev = m[5] !== undefined;
    const devNum = m[5] ? parseInt(m[5], 10) : 0;
    return { epoch, release, preTag, preNum, hasPost, postNum, hasDev, devNum };
  };

  const pa = parsePep(a);
  const pb = parsePep(b);
  if (!pa || !pb) {
    return compareDebianVersions(a, b);
  }
  if (pa.epoch !== pb.epoch) {
    return pa.epoch - pb.epoch;
  }
  const maxRel = Math.max(pa.release.length, pb.release.length);
  for (let i = 0; i < maxRel; i++) {
    const na = pa.release[i] ?? 0;
    const nb = pb.release[i] ?? 0;
    if (na !== nb) {
      return na - nb;
    }
  }
  // dev on final release sorts before pre-releases of same release
  if (pa.preTag !== pb.preTag) {
    if (pa.preTag === 4 && pa.hasDev && pb.preTag < 4) {
      return -1;
    }
    if (pb.preTag === 4 && pb.hasDev && pa.preTag < 4) {
      return 1;
    }
    return pa.preTag - pb.preTag;
  }
  if (pa.preNum !== pb.preNum) {
    return pa.preNum - pb.preNum;
  }
  if (pa.hasPost !== pb.hasPost) {
    return pa.hasPost ? 1 : -1;
  }
  if (pa.postNum !== pb.postNum) {
    return pa.postNum - pb.postNum;
  }
  if (pa.hasDev !== pb.hasDev) {
    return pa.hasDev ? -1 : 1;
  }
  return pa.devNum - pb.devNum;
}

export function compareCalver(a: string, b: string): number {
  const segsA = a.split(/[.\-_+]/);
  const segsB = b.split(/[.\-_+]/);
  const maxLen = Math.max(segsA.length, segsB.length);
  for (let i = 0; i < maxLen; i++) {
    const sa = segsA[i];
    const sb = segsB[i];
    if (sa === undefined) {
      return -1;
    }
    if (sb === undefined) {
      return 1;
    }
    if (sa === sb) {
      continue;
    }
    if (/^\d+$/.test(sa) && /^\d+$/.test(sb)) {
      const na = BigInt(sa);
      const nb = BigInt(sb);
      if (na !== nb) {
        return na < nb ? -1 : 1;
      }
    } else {
      const cmp = sa.localeCompare(sb);
      if (cmp !== 0) {
        return cmp;
      }
    }
  }
  return 0;
}

export function compareNumeric(a: string, b: string): number {
  const normA = a.replace(/^[^\d]*/, '');
  const normB = b.replace(/^[^\d]*/, '');
  if (/^\d+$/.test(normA) && /^\d+$/.test(normB)) {
    const na = BigInt(normA);
    const nb = BigInt(normB);
    return na === nb ? 0 : na < nb ? -1 : 1;
  }
  const fa = parseFloat(normA);
  const fb = parseFloat(normB);
  if (!Number.isNaN(fa) && !Number.isNaN(fb) && fa !== fb) {
    return fa - fb;
  }
  return compareCalver(a, b);
}

const STRICT_SEMVER_RE = /^\d+\.\d+(?:\.\d+)?(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

export function compareVersions(a: string, b: string, scheme: VersionScheme = 'auto'): number {
  if (a === b) {
    return 0;
  }
  switch (scheme) {
    case 'semver':
      return compareSemver(a, b);
    case 'dpkg':
      return compareDebianVersions(a, b);
    case 'calver':
      return compareCalver(a, b);
    case 'pep440':
      return comparePep440(a, b);
    case 'numeric':
      return compareNumeric(a, b);
    case 'lexicographic':
      return a < b ? -1 : 1;
    case 'auto':
    default:
      if (STRICT_SEMVER_RE.test(a) && STRICT_SEMVER_RE.test(b)) {
        return compareSemver(a, b);
      }
      return compareDebianVersions(a, b);
  }
}
