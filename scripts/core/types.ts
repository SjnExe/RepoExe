export interface ResourceConfig {
  zram?: number;
  swap?: number;
  free_space?: boolean;
  tmpfs?: number;
}

export type PackageInterface = 'cli' | 'gui' | 'tui' | 'both';

export type UpdateStrategy =
  | 'git_tag'
  | 'github_release'
  | 'github_tag'
  | 'gitlab_release'
  | 'gitlab_tag'
  | 'npm'
  | 'pypi'
  | 'crates'
  | 'repology'
  | 'custom';

export type VersionScheme =
  'auto' | 'semver' | 'dpkg' | 'calver' | 'pep440' | 'numeric' | 'lexicographic';

export interface UpdateConfig {
  /** Upstream package/project identifier (npm, pypi, crates, repology, or owner/repo). */
  package?: string;
  /** Channel or dist-tag (e.g. 'latest', 'canary', 'next' for npm). */
  tag?: string;
  /** Custom API/page URL override (used by gitlab, repology, custom regex scraping, etc.). */
  url?: string;
  /** Regex pattern with capture group 1 (or full match) to extract version. */
  regex?: string;
  /** Include prereleases (alpha, beta, rc, dev, canary, etc.). */
  prerelease?: boolean;
  /** Versioning scheme for comparing versions. Defaults to 'auto'. */
  version_scheme?: VersionScheme;
  /** Update `#<ref>` fragment in `source` when upstream provides a commit/ref (e.g. npm gitHead). */
  update_source_ref?: boolean;
}

export interface SubpackageDefinition {
  name?: string;
  description?: string;
  arch?: string;
  include?: string[];
  files?: string[];
  auto?: 'dev' | 'doc' | 'static';
  type?: 'auto:dev' | 'auto:doc' | 'auto:static';
  deps?: string[];
  parent_dep?: 'exact' | 'same-version' | 'none' | string;
  recommends?: string[];
  suggests?: string[];
  conflicts?: string[];
  provides?: string[];
  replaces?: string[];
  producer_arch?: string;
  multiarch?: string;
  section?: string;
  priority?: string;
  interface?: PackageInterface;
  tags?: string[];
  component?: string;
}

export interface NamedSubpackageDefinition extends SubpackageDefinition {
  name: string;
}

export interface RecipeDefinition {
  name: string;
  version: string;
  epoch?: number;
  revision?: number;
  arch?: string | string[];
  arches?: string[];
  description?: string;
  license?: string;
  homepage?: string;
  maintainer?: string;
  uploaders?: string[] | string;
  component?: string;
  section?: string;
  priority?: string;
  interface?: PackageInterface;
  tags?: string[];
  build_system?: string;
  source?: string | string[] | null;
  sources?: string[] | null;
  mirrors?: string[] | null;
  sha256?: string | null;
  formats?: string[];
  build_deps?: string[];
  deps?: string[];
  recommends?: string[];
  suggests?: string[];
  conflicts?: string[];
  provides?: string[];
  replaces?: string[];
  breaks?: string[];
  enhances?: string[];
  multiarch?: string;
  subpackages?:
    | Record<string, SubpackageDefinition | 'auto:dev' | 'auto:doc' | 'auto:static'>
    | Array<NamedSubpackageDefinition | 'auto:dev' | 'auto:doc' | 'auto:static'>;
  maintainer_scripts?: Record<string, string>;
  resources?: ResourceConfig;
  heavy_build?: boolean;
  cache?: boolean;
  auto_update?: boolean;
  update_strategy?: UpdateStrategy | string | null;
  update_config?: UpdateConfig;
  version_scheme?: VersionScheme;
  custom_update_cmd?: string | null;
  patches?: string[];
  cflags?: string | null;
  cxxflags?: string | null;
  ldflags?: string | null;
  phases?: Partial<Record<'prepare' | 'configure' | 'make' | 'install' | 'test', string>>;
  vars?: Record<string, string>;
  env?: Record<string, string>;
  toolchains?: Record<string, string>;
  ndk?: '30' | '23c' | string;
}

export function defineRecipe(definition: RecipeDefinition): RecipeDefinition {
  return {
    component: 'main',
    priority: 'optional',
    formats: ['apt'],
    resources: { zram: 0, swap: 0, tmpfs: 1 },
    ...(definition.arch === undefined && definition.arches === undefined
      ? { arch: ['aarch64', 'arm', 'x86_64', 'i686'] }
      : {}),
    ...definition,
  };
}

/** Generates a standard ELF architecture verification test script for a packaged binary. */
export function elfTest(binary: string, extraCheck = ''): string {
  const extraBlock = extraCheck
    ? `
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { [ "$HOST_ARCH" = "aarch64" ] && echo "$ELF_MACHINE" | grep -qi "AArch64"; } || \\
   { [ "$HOST_ARCH" = "armv7l" ] && echo "$ELF_MACHINE" | grep -qi "ARM"; } || \\
   { [ "$HOST_ARCH" = "i686" ] && echo "$ELF_MACHINE" | grep -qi "80386"; }; then
${extraCheck}
fi`
    : '';
  return `BIN_PATH="$(command -v ${binary} 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/${binary}" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/${binary}"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/${binary}" ]; then
  BIN_PATH="\${PREFIX}/bin/${binary}"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: ${binary} executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
EXPECTED_ARCH="\${TARGET_ARCH:-$HOST_ARCH}"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { { [ "$EXPECTED_ARCH" = "x86_64" ] || [ "$EXPECTED_ARCH" = "amd64" ]; } && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$EXPECTED_ARCH" = "aarch64" ] || [ "$EXPECTED_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; } || \\
   { { [ "$EXPECTED_ARCH" = "arm" ] || [ "$EXPECTED_ARCH" = "armv7l" ] || [ "$EXPECTED_ARCH" = "armhf" ]; } && echo "$ELF_MACHINE" | grep -qi "ARM"; } || \\
   { { [ "$EXPECTED_ARCH" = "i686" ] || [ "$EXPECTED_ARCH" = "x86" ] || [ "$EXPECTED_ARCH" = "i386" ]; } && echo "$ELF_MACHINE" | grep -qi "80386"; }; then
  true
else
  echo "Error: ELF machine ($ELF_MACHINE) does not match expected architecture ($EXPECTED_ARCH)" >&2
  exit 1
fi${extraBlock}`;
}

export interface PackageRecipe {
  name: string;
  version: string;
  epoch: number;
  revision: number;
  arch: string;
  arches?: string[];
  description: string;
  license: string;
  homepage: string;
  maintainer: string;
  uploaders?: string[];
  component: string;
  section?: string;
  priority?: string;
  interface?: PackageInterface;
  tags?: string[];
  build_system: string;
  source: string | null;
  sources?: string[];
  mirrors?: string[];
  sha256: string | null;
  formats: string[];
  build_deps: string[];
  deps: string[];
  recommends: string[];
  suggests: string[];
  conflicts: string[];
  provides: string[];
  replaces: string[];
  breaks?: string[];
  enhances?: string[];
  multiarch?: string;
  subpackages?: Record<string, SubpackageDefinition>;
  maintainer_scripts?: Record<string, string>;
  resources: ResourceConfig;
  heavy_build: boolean;
  cache: boolean;
  auto_update: boolean;
  update_strategy: string | null;
  update_config?: UpdateConfig;
  version_scheme?: VersionScheme;
  custom_update_cmd: string | null;
  patches: string[];
  cflags: string | null;
  cxxflags: string | null;
  ldflags: string | null;
  phases: Record<string, string>;
  vars: Record<string, string>;
  env: Record<string, string>;
  toolchains: Record<string, string>;
  state_hash: string;
  ndk?: '30' | '23c' | string;
  producer_arch?: string;
}
