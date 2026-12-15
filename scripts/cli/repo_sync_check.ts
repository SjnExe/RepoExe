import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { normalizeArch } from '../core/dependencies.ts';
import { parseRecipe } from '../core/parser.ts';
import type { PackageRecipe } from '../core/types.ts';
import { compareDebianVersions, formatDebianVersion } from '../core/version.ts';

export const TARGET_ARCHES = ['aarch64', 'arm', 'x86_64', 'i686'] as const;
export const DEFAULT_COMPONENTS = ['main', 'gui'] as const;

export interface RepoDriftItem {
  name: string;
  arch: string;
  expectedVersion: string;
  publishedVersion: string | null;
  status: 'missing' | 'outdated';
}

/** Resolves the GitHub Releases APT base URL for an owner/repo slug. */
export function resolveAptBaseUrl(repository = process.env.GITHUB_REPOSITORY || ''): string {
  const override = process.env.REPOEXE_APT_URL?.trim();
  if (override) {
    return override.replace(/\/+$/, '');
  }
  const parts = repository.split('/').filter(Boolean);
  if (parts.length === 2) {
    const [owner, repo] = parts;
    return `https://github.com/${owner}/${repo}/releases/download`;
  }
  return 'https://github.com/OrgExe/RepoExe/releases/download';
}

/** Parses the `Components:` header from an APT `Release` file. */
export function parseReleaseComponents(releaseContent: string): string[] {
  for (const line of releaseContent.split(/\r?\n/)) {
    if (line.startsWith('Components:')) {
      return line.slice('Components:'.length).trim().split(/\s+/).filter(Boolean);
    }
  }
  return [];
}

/** Parses an APT `Packages` index into a map of package name to highest published version. */
export function parsePackagesIndex(content: string): Map<string, string> {
  const packages = new Map<string, string>();
  const stanzas = content.trim().split(/\r?\n\r?\n+/);
  for (const stanza of stanzas) {
    if (!stanza.trim()) {
      continue;
    }
    let pkgName = '';
    let pkgVersion = '';
    for (const line of stanza.split(/\r?\n/)) {
      if (line.startsWith('Package:')) {
        pkgName = line.slice('Package:'.length).trim();
      } else if (line.startsWith('Version:')) {
        pkgVersion = line.slice('Version:'.length).trim();
      }
    }
    if (!pkgName || !pkgVersion) {
      continue;
    }
    const existing = packages.get(pkgName);
    if (!existing || compareDebianVersions(pkgVersion, existing) > 0) {
      packages.set(pkgName, pkgVersion);
    }
  }
  return packages;
}

/** Resolves the concrete target architectures a recipe is expected to publish for. */
export function getExpectedArchitectures(
  recipe: Partial<Pick<PackageRecipe, 'arch' | 'arches'>>,
): string[] {
  const raw = recipe.arches?.length ? recipe.arches : recipe.arch ? [recipe.arch] : ['all'];
  const expanded = new Set<string>();
  for (const entry of raw) {
    const norm = normalizeArch(entry);
    if (norm === 'all') {
      for (const arch of TARGET_ARCHES) {
        expanded.add(arch);
      }
    } else if ((TARGET_ARCHES as readonly string[]).includes(norm)) {
      expanded.add(norm);
    }
  }
  if (expanded.size === 0) {
    return [...TARGET_ARCHES];
  }
  return [...expanded].sort();
}

/** Compares local recipes against live published APT package indexes per architecture. */
export function findRepoDrift(
  recipes: Array<
    Pick<PackageRecipe, 'name' | 'version'> &
      Partial<Pick<PackageRecipe, 'revision' | 'epoch' | 'arch' | 'arches'>>
  >,
  publishedByArch: Record<string, Map<string, string>>,
): RepoDriftItem[] {
  const drift: RepoDriftItem[] = [];
  for (const recipe of recipes) {
    const expectedVersion = formatDebianVersion(recipe);
    for (const arch of getExpectedArchitectures(recipe)) {
      const publishedVersion = publishedByArch[arch]?.get(recipe.name) ?? null;
      if (!publishedVersion) {
        drift.push({
          name: recipe.name,
          arch,
          expectedVersion,
          publishedVersion: null,
          status: 'missing',
        });
      } else if (compareDebianVersions(publishedVersion, expectedVersion) < 0) {
        drift.push({
          name: recipe.name,
          arch,
          expectedVersion,
          publishedVersion,
          status: 'outdated',
        });
      }
    }
  }
  return drift.sort((a, b) => a.name.localeCompare(b.name) || a.arch.localeCompare(b.arch));
}

/** Formats drift items as a grouped Markdown summary table for GitHub issues and logs. */
export function formatDriftMarkdown(drift: RepoDriftItem[]): string {
  if (drift.length === 0) {
    return 'All recipes are in sync with the live APT repository.';
  }
  const byPackage = new Map<string, RepoDriftItem[]>();
  for (const item of drift) {
    const list = byPackage.get(item.name) ?? [];
    list.push(item);
    byPackage.set(item.name, list);
  }
  const lines = ['| Package | Expected Version | Published State |', '| :--- | :--- | :--- |'];
  for (const [pkgName, items] of byPackage) {
    const expected = items[0].expectedVersion;
    const states = items
      .map((i) =>
        i.publishedVersion ? `${i.arch}: \`${i.publishedVersion}\`` : `${i.arch}: _missing_`,
      )
      .join(', ');
    lines.push(`| \`${pkgName}\` | \`${expected}\` | ${states} |`);
  }
  return lines.join('\n');
}

export function loadAllRecipes(pkgRoot = resolve('pkg')): PackageRecipe[] {
  const recipes: PackageRecipe[] = [];
  for (const entry of readdirSync(pkgRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }
    const recipePath = join(pkgRoot, entry.name, 'recipe.ts');
    if (existsSync(recipePath)) {
      recipes.push(parseRecipe(recipePath));
    }
  }
  return recipes;
}

/** Parses a flat APT `Packages` index into per-architecture maps of package name to highest version. */
export function parsePackagesIndexByArch(
  content: string,
  arches: readonly string[] = TARGET_ARCHES,
): Record<string, Map<string, string>> {
  const byArch: Record<string, Map<string, string>> = {};
  for (const arch of arches) {
    byArch[arch] = new Map<string, string>();
  }
  const stanzas = content.trim().split(/\r?\n\r?\n+/);
  for (const stanza of stanzas) {
    if (!stanza.trim()) {
      continue;
    }
    let pkgName = '';
    let pkgVersion = '';
    let pkgArch = '';
    for (const line of stanza.split(/\r?\n/)) {
      if (line.startsWith('Package:')) {
        pkgName = line.slice('Package:'.length).trim();
      } else if (line.startsWith('Version:')) {
        pkgVersion = line.slice('Version:'.length).trim();
      } else if (line.startsWith('Architecture:')) {
        pkgArch = line.slice('Architecture:'.length).trim();
      }
    }
    if (!pkgName || !pkgVersion) {
      continue;
    }
    const normArch = pkgArch ? normalizeArch(pkgArch) : 'all';
    const targetArches = normArch === 'all' ? arches : byArch[normArch] ? [normArch] : [];
    for (const arch of targetArches) {
      const targetMap = byArch[arch];
      const existing = targetMap.get(pkgName);
      if (!existing || compareDebianVersions(pkgVersion, existing) > 0) {
        targetMap.set(pkgName, pkgVersion);
      }
    }
  }
  return byArch;
}

export async function fetchLivePackagesByArch(
  aptBaseUrl: string,
  components: readonly string[] = DEFAULT_COMPONENTS,
  arches: readonly string[] = TARGET_ARCHES,
): Promise<Record<string, Map<string, string>>> {
  const byArch: Record<string, Map<string, string>> = {};
  for (const arch of arches) {
    byArch[arch] = new Map<string, string>();
  }

  await Promise.all(
    components.map(async (component) => {
      const url = `${aptBaseUrl}/apt-${component}/Packages`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Failed to fetch APT index ${url}: HTTP ${res.status}`);
      }
      const text = await res.text();
      const parsedByArch = parsePackagesIndexByArch(text, arches);
      for (const arch of arches) {
        const targetMap = byArch[arch];
        for (const [pkg, ver] of parsedByArch[arch]) {
          const existing = targetMap.get(pkg);
          if (!existing || compareDebianVersions(ver, existing) > 0) {
            targetMap.set(pkg, ver);
          }
        }
      }
    }),
  );
  return byArch;
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const jsonFlag = args.includes('--json');
    const markdownFlag = args.includes('--markdown');
    const baseUrlIdx = args.indexOf('--base-url');
    const baseUrl =
      baseUrlIdx !== -1 && args[baseUrlIdx + 1]
        ? args[baseUrlIdx + 1].replace(/\/+$/, '')
        : resolveAptBaseUrl();

    const recipes = loadAllRecipes();
    const publishedByArch = await fetchLivePackagesByArch(baseUrl);
    const drift = findRepoDrift(recipes, publishedByArch);

    if (jsonFlag) {
      console.log(JSON.stringify({ baseUrl, totalRecipes: recipes.length, drift }, null, 2));
    } else if (markdownFlag) {
      console.log(formatDriftMarkdown(drift));
    } else if (drift.length === 0) {
      console.log(`✓ All ${recipes.length} recipes are synced with ${baseUrl}`);
    } else {
      console.error(`✗ Found ${drift.length} out-of-sync package entries against ${baseUrl}:`);
      console.error(formatDriftMarkdown(drift));
    }

    process.exit(drift.length > 0 ? 1 : 0);
  } catch (err) {
    console.error(
      `Error checking APT repository sync: ${err instanceof Error ? err.message : String(err)}`,
    );
    process.exit(2);
  }
}
