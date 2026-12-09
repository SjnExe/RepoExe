import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'gplanarity',
  version: '17908',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'Planarity graph untangling puzzle game\n A GTK3 puzzle game where the objective is to untangle planar graphs by dragging vertices until no edges cross.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://salsa.debian.org/games-team/gplanarity',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://salsa.debian.org/games-team/gplanarity.git#upstream/{version}',
  formats: ['apt'],
  build_deps: ['gtk3', 'freetype', 'fontconfig', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk3', 'freetype', 'fontconfig'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
export CFLAGS="-Wno-error \${CFLAGS:-}"
CROSS_FILE="/tmp/meson-cross.ini"
if [ -n "\${TMPDIR}" ] && [ -f "\${TMPDIR}/meson-cross.ini" ]; then
  CROSS_FILE="\${TMPDIR}/meson-cross.ini"
fi
meson setup build \\
  --cross-file "\${CROSS_FILE}" \\
  --prefix="\${PREFIX}" \\
  --libdir="\${PREFIX}/lib" \\
  -Dwarning_level=0
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gPlanarity" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/gPlanarity" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/gPlanarity"
elif [ -x "\${PREFIX}/bin/gPlanarity" ]; then
  BIN_PATH="\${PREFIX}/bin/gPlanarity"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: gPlanarity executable not found in staged package or PREFIX" >&2
  exit 1
fi
READELF_OUT="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$READELF_OUT"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(printf '%s\\n' "$READELF_OUT" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && [ "$ELF_MACHINE" = "Advanced Micro Devices X86-64" ]; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && [ "$ELF_MACHINE" = "AArch64" ] && [ -e /system/bin/linker64 ]; }; then
  if [ -n "\${DISPLAY:-}" ]; then
    env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
  fi
fi
`,
  },
});
