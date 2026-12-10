import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'pgn-extract',
  version: '19.04',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Portable Game Notation (PGN) extractor\n Command-line tool for searching, filtering, and manipulating PGN chess game files.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://www.cs.kent.ac.uk/people/staff/djb/pgn-extract/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/vlegout/pgn-extract.git#upstream/{version}',
  formats: ['apt'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
make -j4 pgn-extract \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -c -O3 -std=c99 -D__linux__" \\
  LDFLAGS="\${LDFLAGS}"
`,
    install: `set -e
install -Dm755 pgn-extract "\${DESTDIR}\${PREFIX}/bin/pgn-extract"
if [ -f eco.pgn ]; then
  install -Dm644 eco.pgn "\${DESTDIR}\${PREFIX}/share/pgn-extract/eco.pgn"
fi
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/pgn-extract" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v pgn-extract 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/pgn-extract" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/pgn-extract"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/pgn-extract" ]; then
  BIN_PATH="\${PREFIX}/bin/pgn-extract"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: pgn-extract executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  OUT="$(env -u LD_LIBRARY_PATH "$BIN_PATH" --help 2>&1 || true)"
  echo "$OUT" | grep -qi "pgn-extract"
fi
`,
  },
});
