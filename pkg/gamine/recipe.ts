import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'gamine',
  version: '1.6',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::toys', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'Interactive drawing game for young children\n Gamine is a game designed for young children using the mouse to draw coloured dots and lines on the screen with GTK3 and GStreamer sound effects.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://salsa.debian.org/games-team/gamine',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://salsa.debian.org/games-team/gamine.git#upstream/{version}',
  formats: ['apt'],
  build_deps: ['gtk3', 'gstreamer', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk3', 'gstreamer'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    make: `export SCCACHE_DISABLE=1
NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CC="\${NDK_BIN}/aarch64-linux-android24-clang" ;;
  arm)           CC="\${NDK_BIN}/armv7a-linux-androideabi24-clang" ;;
  x86_64)        CC="\${NDK_BIN}/x86_64-linux-android24-clang" ;;
  i686)          CC="\${NDK_BIN}/i686-linux-android24-clang" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
make -j4 \\
  CC="\${CC}" \\
  PREFIX="\${PREFIX}" \\
  SYSCONFDIR="\${PREFIX}/etc" \\
  CFLAGS="-Wall -Wno-error \${CFLAGS:-}" \\
  LDFLAGS="\${LDFLAGS:-}"
`,
    install: `make install \\
  DESTDIR="\${DESTDIR}" \\
  PREFIX="\${PREFIX}" \\
  SYSCONFDIR="\${PREFIX}/etc"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gamine" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/gamine" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/gamine"
elif [ -x "\${PREFIX}/bin/gamine" ]; then
  BIN_PATH="\${PREFIX}/bin/gamine"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: gamine executable not found in staged package or PREFIX" >&2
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
