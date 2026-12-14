import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { parseRecipe } from '../core/parser.ts';
import type { PackageRecipe } from '../core/types.ts';

function getGitHubHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'User-Agent': 'RepoExe' };
  const token = process.env.GH_PAT || process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export function extractSemver(raw: string, allowIntegerOnly = false): string | null {
  const match = raw.match(/v?(\d+\.\d+(?:\.\d+)?(?:[a-zA-Z0-9.-]+)?)/);
  if (match) {
    return match[1];
  }
  if (allowIntegerOnly) {
    const intMatch = raw.match(/^v?(\d+(?:[a-zA-Z0-9.+-]+)?)$/);
    return intMatch ? intMatch[1] : null;
  }
  return null;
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

export async function fetchGithubRelease(owner: string, repo: string): Promise<string | null> {
  const url = `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
  try {
    const resp = await fetch(url, {
      headers: getGitHubHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (resp.ok) {
      const data = (await resp.json()) as { tag_name?: string };
      const tag = data.tag_name || '';
      return extractSemver(tag);
    }
    console.error(
      `[upstream_check] GitHub release check failed for ${owner}/${repo}: HTTP ${resp.status}`,
    );
  } catch (err) {
    console.error(`[upstream_check] GitHub release check error for ${owner}/${repo}: ${err}`);
  }
  return null;
}

export async function fetchGithubTag(owner: string, repo: string): Promise<string | null> {
  const url = `https://api.github.com/repos/${owner}/${repo}/tags?per_page=100`;
  try {
    const resp = await fetch(url, {
      headers: getGitHubHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (resp.ok) {
      const data = (await resp.json()) as Array<{ name?: string }>;
      const versions: string[] = [];
      for (const t of data) {
        const rawName = t.name || '';
        const ver = extractSemver(rawName);
        if (!ver) {
          continue;
        }
        const dashIdx = ver.indexOf('-');
        if (dashIdx !== -1) {
          const pre = ver.slice(dashIdx + 1);
          if (/(alpha|beta|rc|dev|test)/i.test(pre)) {
            continue;
          }
        }
        versions.push(ver);
      }
      if (versions.length > 0) {
        versions.sort(compareSemver);
        return versions[versions.length - 1];
      }
    } else {
      console.error(
        `[upstream_check] GitHub tag check failed for ${owner}/${repo}: HTTP ${resp.status}`,
      );
    }
  } catch (err) {
    console.error(`[upstream_check] GitHub tag check error for ${owner}/${repo}: ${err}`);
  }
  return null;
}

export function extractVersionFromTag(
  tag: string,
  tagTemplate?: string,
  allowIntegerOnly = false,
  currentVersion?: string,
): string | null {
  let candidate = tag;
  let integerAllowed = allowIntegerOnly;
  let normalizedTemplate = tagTemplate;
  if (normalizedTemplate && !normalizedTemplate.includes('{version}') && currentVersion) {
    normalizedTemplate = normalizedTemplate.replace(currentVersion, '{version}');
  }

  if (normalizedTemplate && normalizedTemplate.includes('{version}')) {
    const idx = normalizedTemplate.indexOf('{version}');
    const prefix = normalizedTemplate.slice(0, idx);
    const suffix = normalizedTemplate.slice(idx + '{version}'.length);
    if (!tag.startsWith(prefix) || (suffix && !tag.endsWith(suffix))) {
      return null;
    }
    candidate = tag.slice(prefix.length, suffix ? tag.length - suffix.length : undefined);
    if (!candidate || candidate.includes('/')) {
      return null;
    }
    if (prefix) {
      integerAllowed = integerAllowed || /^\d+$/.test(candidate);
    }
  } else if (tag.startsWith('debian/')) {
    return null;
  }

  const ver = extractSemver(candidate, integerAllowed);
  if (!ver) {
    return null;
  }
  const suffixMatch = ver.match(/^\d+(?:\.\d+)*(.*)$/);
  const suffix = suffixMatch ? suffixMatch[1] : '';
  if (suffix && /(alpha|beta|rc|dev|test)/i.test(suffix)) {
    return null;
  }
  return ver;
}

export function fetchGitTag(
  gitUrl: string,
  allowIntegerOnly = false,
  currentVersion?: string,
): string | null {
  const hashIdx = gitUrl.indexOf('#');
  const cleanUrl = hashIdx === -1 ? gitUrl : gitUrl.slice(0, hashIdx);
  const tagTemplate = hashIdx === -1 ? undefined : gitUrl.slice(hashIdx + 1);
  const res = Bun.spawnSync(['git', 'ls-remote', '--tags', '--refs', cleanUrl], {
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const stdout = res.stdout ? new TextDecoder().decode(res.stdout) : '';
  if (res.exitCode !== 0) {
    const stderr = res.stderr ? new TextDecoder().decode(res.stderr).trim() : '';
    console.error(
      `[upstream_check] git ls-remote failed for ${cleanUrl}: ${stderr || `exit ${res.exitCode}`}`,
    );
    return null;
  }
  if (stdout) {
    const lines = stdout.trim().split('\n');
    const versions: string[] = [];
    for (const line of lines) {
      if (line.includes('^{}')) {
        continue;
      }
      const ref = line.split('\t')[1] || '';
      const tag = ref.replace(/^refs\/tags\//, '') || line.split('/').pop() || '';
      const ver = extractVersionFromTag(tag, tagTemplate, allowIntegerOnly, currentVersion);
      if (ver) {
        versions.push(ver);
      }
    }
    if (versions.length > 0) {
      versions.sort(compareSemver);
      return versions[versions.length - 1];
    }
  }
  return null;
}

export async function checkPackageUpstream(recipe: PackageRecipe): Promise<string | null> {
  const strategy = recipe.update_strategy;
  if (!strategy || !recipe.auto_update) {
    return null;
  }

  const srcUrl = recipe.source || '';
  if (strategy === 'github_release' || strategy === 'github_tag') {
    const match = srcUrl.match(/github\.com\/([^/]+)\/([^/.#]+)/);
    if (match) {
      const [, owner, repo] = match;
      if (strategy === 'github_release') {
        return await fetchGithubRelease(owner, repo);
      }
      if (strategy === 'github_tag') {
        return await fetchGithubTag(owner, repo);
      }
    }
  } else if (strategy === 'git_tag') {
    return fetchGitTag(srcUrl, !recipe.version.includes('.'), recipe.version);
  } else if (strategy === 'custom' && recipe.custom_update_cmd) {
    const res = Bun.spawnSync(['sh', '-c', recipe.custom_update_cmd], {
      stdout: 'pipe',
      stderr: 'pipe',
    });
    const stdout = res.stdout ? new TextDecoder().decode(res.stdout) : '';
    if (res.exitCode === 0 && stdout) {
      return extractSemver(stdout.trim());
    }
  }
  return null;
}

export interface UpstreamUpdateCandidate {
  name: string;
  oldVersion: string;
  newVersion: string;
  heavy: boolean;
  maintainer?: string;
  uploaders?: string[];
}

async function main(): Promise<void> {
  const jsonMode = process.argv.includes('--json');
  const pkgsDir = resolve('pkg');
  const entries = readdirSync(pkgsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);

  const recipes: PackageRecipe[] = [];
  for (const name of entries) {
    const rFile = join(pkgsDir, name, 'recipe.ts');
    if (existsSync(rFile)) {
      try {
        const recipe = parseRecipe(rFile);
        if (recipe.auto_update) {
          recipes.push(recipe);
        }
      } catch {}
    }
  }

  const results: UpstreamUpdateCandidate[] = [];
  const CONCURRENCY = 8;
  for (let i = 0; i < recipes.length; i += CONCURRENCY) {
    const batch = recipes.slice(i, i + CONCURRENCY);
    const settled = await Promise.all(
      batch.map(async (recipe) => {
        try {
          const latest = await checkPackageUpstream(recipe);
          if (latest && compareSemver(latest, recipe.version) > 0) {
            return {
              name: recipe.name,
              oldVersion: recipe.version,
              newVersion: latest,
              heavy: Boolean(
                recipe.heavy_build ||
                (recipe.resources?.swap ?? 0) > 0 ||
                (recipe.resources?.zram ?? 0) > 0,
              ),
              maintainer: recipe.maintainer,
              uploaders: recipe.uploaders,
            } satisfies UpstreamUpdateCandidate;
          }
        } catch {}
        return null;
      }),
    );
    for (const item of settled) {
      if (item) {
        results.push(item);
      }
    }
  }

  if (jsonMode) {
    console.log(JSON.stringify(results));
  } else {
    for (const item of results) {
      console.log(`Update available for ${item.name}: ${item.oldVersion} -> ${item.newVersion}`);
    }
  }
}

if (import.meta.main) {
  main();
}
