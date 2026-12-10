import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'jester',
  version: '1.0',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::board', 'interface::x11', 'x11::application', 'role::program'],
  description:
    'Board game similar to Othello for X11\n A classic X11 strategy board game where you flip opponent pieces.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://wiki.debian.org/Games/Jester',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/games-team/jester.git#upstream/{version}',
  formats: ['apt'],
  build_deps: ['libx11'],
  deps: ['libx11'],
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
make -j4 jester \\
  CC="\${CC} \${CFLAGS} -Wall -O2 -I\${PREFIX}/include" \\
  LIBDIR="\${LDFLAGS} -L\${PREFIX}/lib" \\
  LIBS="-lX11"
`,
    install: `set -e
install -Dm755 jester "\${DESTDIR}\${PREFIX}/bin/jester"
install -Dm644 jester.6 "\${DESTDIR}\${PREFIX}/share/man/man6/jester.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/jester" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v jester 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/jester" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/jester"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/jester" ]; then
  BIN_PATH="\${PREFIX}/bin/jester"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: jester executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
