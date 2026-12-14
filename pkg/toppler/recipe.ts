import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'toppler',
  version: '1.3',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Classic Nebulus-style tower climbing platformer\n Tower Toppler is a reimplementation of the classic game Nebulus, where you guide a green creature up revolving sci-fi towers while dodging robotic enemies.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://gitlab.com/roever/toppler',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.com/roever/toppler.git#v{version}',
  formats: ['apt'],
  build_deps: ['sdl2', 'sdl2-mixer', 'zlib'],
  deps: ['sdl2', 'sdl2-mixer', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CXX_BIN="\${NDK_BIN}/aarch64-linux-android24-clang++" ;;
  arm) CXX_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang++" ;;
  x86_64) CXX_BIN="\${NDK_BIN}/x86_64-linux-android24-clang++" ;;
  i686) CXX_BIN="\${NDK_BIN}/i686-linux-android24-clang++" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
PKG_CONFIG_LIBDIR="\${PREFIX}/lib/pkgconfig" \\
make -j4 \\
  CXX="\${CXX_BIN}" \\
  PREFIX="\${PREFIX}" \\
  BINDIR="\${PREFIX}/bin" \\
  DATADIR="\${PREFIX}/share" \\
  STATEDIR="\${PREFIX}/var/toppler" \\
  LOCALEDIR="\${PREFIX}/share/locale" \\
  MANDIR="\${PREFIX}/share/man" \\
  PKGDATADIR="\${PREFIX}/share/toppler" \\
  CXXFLAGS="-Wall -Wextra -O2 -std=c++17 \${CXXFLAGS:-}" \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}"
`,
    install: `make install \\
  DESTDIR="\${DESTDIR}" \\
  PREFIX="\${PREFIX}" \\
  BINDIR="\${PREFIX}/bin" \\
  DATADIR="\${PREFIX}/share" \\
  STATEDIR="\${PREFIX}/var/toppler" \\
  LOCALEDIR="\${PREFIX}/share/locale" \\
  MANDIR="\${PREFIX}/share/man" \\
  PKGDATADIR="\${PREFIX}/share/toppler"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/toppler" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/toppler" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/toppler"
elif [ -x "\${PREFIX}/bin/toppler" ]; then
  BIN_PATH="\${PREFIX}/bin/toppler"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: toppler executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
ELF_MACHINE="$(printf '%s\\n' "$ELF_HDR" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2; exit}')"
HOST_ARCH="$(uname -m)"
if { [ "$HOST_ARCH" = "x86_64" ] && printf '%s' "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && printf '%s' "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" -h >/dev/null 2>&1 || true
fi
`,
  },
});
