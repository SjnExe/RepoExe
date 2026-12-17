import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { parseRecipe } from '../core/parser.ts';
import type { PackageRecipe, VersionScheme } from '../core/types.ts';
import { compareSemver, compareVersions } from '../core/version.ts';

export { compareSemver };

export interface UpstreamResult {
  version: string;
  ref?: string;
  source?: string;
  sha256?: string;
}

const PRERELEASE_RE = /(alpha|beta|rc|dev|test|canary|nightly|snapshot|pre)/i;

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

export async function fetchGithubRelease(
  owner: string,
  repo: string,
  includePrerelease = false,
  scheme: VersionScheme = 'auto',
): Promise<string | null> {
  const url = includePrerelease
    ? `https://api.github.com/repos/${owner}/${repo}/releases?per_page=30`
    : `https://api.github.com/repos/${owner}/${repo}/releases/latest`;
  try {
    const resp = await fetch(url, {
      headers: getGitHubHeaders(),
      signal: AbortSignal.timeout(10_000),
    });
    if (resp.ok) {
      if (includePrerelease) {
        const list = (await resp.json()) as Array<{ tag_name?: string; draft?: boolean }>;
        const versions: string[] = [];
        for (const r of list) {
          if (r.draft) {
            continue;
          }
          const ver = extractSemver(r.tag_name || '', true);
          if (ver) {
            versions.push(ver);
          }
        }
        if (versions.length > 0) {
          versions.sort((a, b) => compareVersions(a, b, scheme));
          return versions[versions.length - 1];
        }
      } else {
        const data = (await resp.json()) as { tag_name?: string };
        const tag = data.tag_name || '';
        return extractSemver(tag);
      }
    } else {
      console.error(
        `[upstream_check] GitHub release check failed for ${owner}/${repo}: HTTP ${resp.status}`,
      );
    }
  } catch (err) {
    console.error(`[upstream_check] GitHub release check error for ${owner}/${repo}: ${err}`);
  }
  return null;
}

export async function fetchGithubTag(
  owner: string,
  repo: string,
  includePrerelease = false,
  scheme: VersionScheme = 'auto',
): Promise<string | null> {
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
        if (!includePrerelease && dashIdx !== -1) {
          const pre = ver.slice(dashIdx + 1);
          if (PRERELEASE_RE.test(pre)) {
            continue;
          }
        }
        versions.push(ver);
      }
      if (versions.length > 0) {
        versions.sort((a, b) => compareVersions(a, b, scheme));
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

export async function fetchGitlabVersion(
  host: string,
  projectPath: string,
  mode: 'release' | 'tag',
  includePrerelease = false,
  scheme: VersionScheme = 'auto',
): Promise<string | null> {
  const encoded = encodeURIComponent(projectPath.replace(/\.git$/, ''));
  const endpoint =
    mode === 'release'
      ? `https://${host}/api/v4/projects/${encoded}/releases?per_page=30`
      : `https://${host}/api/v4/projects/${encoded}/repository/tags?per_page=100`;
  try {
    const resp = await fetch(endpoint, {
      headers: { 'User-Agent': 'RepoExe' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(
        `[upstream_check] GitLab ${mode} check failed for ${host}/${projectPath}: HTTP ${resp.status}`,
      );
      return null;
    }
    const items = (await resp.json()) as Array<{ tag_name?: string; name?: string }>;
    const versions: string[] = [];
    for (const item of items) {
      const raw = item.tag_name || item.name || '';
      const ver = extractSemver(raw, true);
      if (!ver) {
        continue;
      }
      if (!includePrerelease && PRERELEASE_RE.test(ver)) {
        continue;
      }
      versions.push(ver);
    }
    if (versions.length > 0) {
      versions.sort((a, b) => compareVersions(a, b, scheme));
      return versions[versions.length - 1];
    }
  } catch (err) {
    console.error(`[upstream_check] GitLab ${mode} check error for ${projectPath}: ${err}`);
  }
  return null;
}

export async function fetchNpmVersion(
  pkgName: string,
  tag = 'latest',
  updateSourceRef = false,
): Promise<UpstreamResult | null> {
  const url = `https://registry.npmjs.org/${encodeURIComponent(pkgName)}/${encodeURIComponent(tag)}`;
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'RepoExe', Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(`[upstream_check] npm check failed for ${pkgName}@${tag}: HTTP ${resp.status}`);
      return null;
    }
    const data = (await resp.json()) as {
      version?: string;
      gitHead?: string;
      dist?: { shasum?: string };
    };
    if (!data.version) {
      return null;
    }
    const result: UpstreamResult = { version: data.version };
    if (updateSourceRef && data.gitHead && /^[0-9a-f]{7,40}$/i.test(data.gitHead)) {
      result.ref = data.gitHead;
    }
    return result;
  } catch (err) {
    console.error(`[upstream_check] npm check error for ${pkgName}@${tag}: ${err}`);
    return null;
  }
}

export async function fetchPypiVersion(
  pkgName: string,
  includePrerelease = false,
  scheme: VersionScheme = 'pep440',
): Promise<string | null> {
  const url = `https://pypi.org/pypi/${encodeURIComponent(pkgName)}/json`;
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'RepoExe', Accept: 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(`[upstream_check] PyPI check failed for ${pkgName}: HTTP ${resp.status}`);
      return null;
    }
    const data = (await resp.json()) as {
      info?: { version?: string };
      releases?: Record<string, Array<{ yanked?: boolean }>>;
    };
    if (includePrerelease && data.releases) {
      const candidates = Object.entries(data.releases)
        .filter(([, files]) => files.some((f) => !f.yanked))
        .map(([ver]) => ver);
      if (candidates.length > 0) {
        candidates.sort((a, b) => compareVersions(a, b, scheme));
        return candidates[candidates.length - 1];
      }
    }
    return data.info?.version || null;
  } catch (err) {
    console.error(`[upstream_check] PyPI check error for ${pkgName}: ${err}`);
    return null;
  }
}

export async function fetchCratesVersion(
  crateName: string,
  includePrerelease = false,
): Promise<string | null> {
  const url = `https://crates.io/api/v1/crates/${encodeURIComponent(crateName)}`;
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'RepoExe (github.com/OrgExe/RepoExe)' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(
        `[upstream_check] crates.io check failed for ${crateName}: HTTP ${resp.status}`,
      );
      return null;
    }
    const data = (await resp.json()) as {
      crate?: { max_stable_version?: string; max_version?: string };
    };
    return (
      (includePrerelease ? data.crate?.max_version : data.crate?.max_stable_version) ||
      data.crate?.max_version ||
      null
    );
  } catch (err) {
    console.error(`[upstream_check] crates.io check error for ${crateName}: ${err}`);
    return null;
  }
}

export async function fetchRepologyVersion(
  projectName: string,
  scheme: VersionScheme = 'auto',
): Promise<string | null> {
  const url = `https://repology.org/api/v1/project/${encodeURIComponent(projectName)}`;
  try {
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'RepoExe (github.com/OrgExe/RepoExe)' },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(
        `[upstream_check] Repology check failed for ${projectName}: HTTP ${resp.status}`,
      );
      return null;
    }
    const entries = (await resp.json()) as Array<{ version?: string; status?: string }>;
    const newest = entries
      .filter((e) => e.status === 'newest' && e.version)
      .map((e) => e.version as string);
    if (newest.length > 0) {
      newest.sort((a, b) => compareVersions(a, b, scheme));
      return newest[newest.length - 1];
    }
  } catch (err) {
    console.error(`[upstream_check] Repology check error for ${projectName}: ${err}`);
  }
  return null;
}

export function extractVersionFromTag(
  tag: string,
  tagTemplate?: string,
  allowIntegerOnly = false,
  currentVersion?: string,
  includePrerelease = false,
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
  if (!includePrerelease && suffix && PRERELEASE_RE.test(suffix)) {
    return null;
  }
  return ver;
}

export function fetchGitTag(
  gitUrl: string,
  allowIntegerOnly = false,
  currentVersion?: string,
  includePrerelease = false,
  scheme: VersionScheme = 'auto',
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
      const ver = extractVersionFromTag(
        tag,
        tagTemplate,
        allowIntegerOnly,
        currentVersion,
        includePrerelease,
      );
      if (ver) {
        versions.push(ver);
      }
    }
    if (versions.length > 0) {
      versions.sort((a, b) => compareVersions(a, b, scheme));
      return versions[versions.length - 1];
    }
  }
  return null;
}

function parseCustomOutput(raw: string, regexPattern?: string): UpstreamResult | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        version?: string;
        ref?: string;
        source?: string;
        sha256?: string;
      };
      if (parsed.version) {
        return {
          version: String(parsed.version),
          ref: parsed.ref ? String(parsed.ref) : undefined,
          source: parsed.source ? String(parsed.source) : undefined,
          sha256: parsed.sha256 ? String(parsed.sha256) : undefined,
        };
      }
    } catch {}
  }
  if (regexPattern) {
    const match = trimmed.match(new RegExp(regexPattern));
    if (match) {
      return { version: match[1] ?? match[0] };
    }
    return null;
  }
  return { version: trimmed.split(/\r?\n/)[0].trim() };
}

export async function checkPackageUpstreamResult(
  recipe: PackageRecipe,
): Promise<UpstreamResult | null> {
  const strategy = recipe.update_strategy;
  if (!strategy || !recipe.auto_update) {
    return null;
  }

  const cfg = recipe.update_config ?? {};
  const scheme: VersionScheme = cfg.version_scheme ?? recipe.version_scheme ?? 'auto';
  const includePrerelease = Boolean(cfg.prerelease);
  const srcUrl = recipe.source || '';

  if (strategy === 'github_release' || strategy === 'github_tag') {
    const repoSlug = cfg.package;
    const match = repoSlug
      ? repoSlug.match(/^([^/]+)\/([^/]+)$/)
      : srcUrl.match(/github\.com\/([^/]+)\/([^/.#]+)/);
    if (match) {
      const [, owner, repo] = match;
      const ver =
        strategy === 'github_release'
          ? await fetchGithubRelease(owner, repo, includePrerelease, scheme)
          : await fetchGithubTag(owner, repo, includePrerelease, scheme);
      return ver ? { version: ver } : null;
    }
  } else if (strategy === 'gitlab_release' || strategy === 'gitlab_tag') {
    const targetUrl = cfg.url || srcUrl;
    const match = targetUrl.match(/https?:\/\/([^/]+)\/(.+?)(?:\.git)?(?:[#/].*)?$/);
    const host = match ? match[1] : 'gitlab.com';
    const projectPath = cfg.package || (match ? match[2] : '');
    if (projectPath) {
      const ver = await fetchGitlabVersion(
        host,
        projectPath,
        strategy === 'gitlab_release' ? 'release' : 'tag',
        includePrerelease,
        scheme,
      );
      return ver ? { version: ver } : null;
    }
  } else if (strategy === 'git_tag') {
    const ver = fetchGitTag(
      cfg.url || srcUrl,
      !recipe.version.includes('.'),
      recipe.version,
      includePrerelease,
      scheme,
    );
    return ver ? { version: ver } : null;
  } else if (strategy === 'npm') {
    const npmPkg = cfg.package || recipe.name;
    return await fetchNpmVersion(npmPkg, cfg.tag || 'latest', Boolean(cfg.update_source_ref));
  } else if (strategy === 'pypi') {
    const ver = await fetchPypiVersion(
      cfg.package || recipe.name,
      includePrerelease,
      cfg.version_scheme ?? recipe.version_scheme ?? 'pep440',
    );
    return ver ? { version: ver } : null;
  } else if (strategy === 'crates') {
    const ver = await fetchCratesVersion(cfg.package || recipe.name, includePrerelease);
    return ver ? { version: ver } : null;
  } else if (strategy === 'repology') {
    const ver = await fetchRepologyVersion(cfg.package || recipe.name, scheme);
    return ver ? { version: ver } : null;
  } else if (strategy === 'custom') {
    const pkgDir = resolve('pkg', recipe.name);
    const tsHook = join(pkgDir, 'update.ts');
    const shHook = join(pkgDir, 'update.sh');
    const hookEnv = {
      ...process.env,
      PKG_NAME: recipe.name,
      PKG_VERSION: recipe.version,
      PKG_SOURCE: srcUrl,
      PKG_DIR: pkgDir,
    };

    if (existsSync(tsHook)) {
      const res = Bun.spawnSync(['bun', tsHook], { stdout: 'pipe', stderr: 'pipe', env: hookEnv });
      const stdout = res.stdout ? new TextDecoder().decode(res.stdout) : '';
      if (res.exitCode === 0 && stdout) {
        return parseCustomOutput(stdout, cfg.regex);
      }
    } else if (existsSync(shHook)) {
      const res = Bun.spawnSync(['sh', shHook], { stdout: 'pipe', stderr: 'pipe', env: hookEnv });
      const stdout = res.stdout ? new TextDecoder().decode(res.stdout) : '';
      if (res.exitCode === 0 && stdout) {
        return parseCustomOutput(stdout, cfg.regex);
      }
    } else if (recipe.custom_update_cmd) {
      const res = Bun.spawnSync(['sh', '-c', recipe.custom_update_cmd], {
        stdout: 'pipe',
        stderr: 'pipe',
        env: hookEnv,
      });
      const stdout = res.stdout ? new TextDecoder().decode(res.stdout) : '';
      if (res.exitCode === 0 && stdout) {
        return parseCustomOutput(stdout, cfg.regex);
      }
    } else if (cfg.url && cfg.regex) {
      try {
        const resp = await fetch(cfg.url, {
          headers: { 'User-Agent': 'RepoExe' },
          signal: AbortSignal.timeout(10_000),
        });
        if (resp.ok) {
          const body = await resp.text();
          return parseCustomOutput(body, cfg.regex);
        }
      } catch {}
    }
  }
  return null;
}

export async function checkPackageUpstream(recipe: PackageRecipe): Promise<string | null> {
  const res = await checkPackageUpstreamResult(recipe);
  return res ? res.version : null;
}

export interface UpstreamUpdateCandidate {
  name: string;
  oldVersion: string;
  newVersion: string;
  ref?: string;
  source?: string;
  sha256?: string;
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
          const latest = await checkPackageUpstreamResult(recipe);
          const scheme: VersionScheme =
            recipe.update_config?.version_scheme ?? recipe.version_scheme ?? 'auto';
          if (latest && compareVersions(latest.version, recipe.version, scheme) > 0) {
            return {
              name: recipe.name,
              oldVersion: recipe.version,
              newVersion: latest.version,
              ...(latest.ref ? { ref: latest.ref } : {}),
              ...(latest.source ? { source: latest.source } : {}),
              ...(latest.sha256 ? { sha256: latest.sha256 } : {}),
              heavy: Boolean(
                recipe.heavy_build ||
                (recipe.resources?.swap ?? 16) > 16 ||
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
