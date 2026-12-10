import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'bombardier',
  version: '0.8.8',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::arcade', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'GNU Bombing utility for the terminal\n Drop bombs from a plane onto buildings before descending into them.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://salsa.debian.org/games-team/bombardier',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/games-team/bombardier.git#debian/{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `set -e
sed -i "s|/var/games/bombardier/bdscore|\${PREFIX}/var/games/bombardier/bdscore|g" hof.c
grep -q "\${PREFIX}/var/games/bombardier/bdscore" hof.c
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
make -j4 bombardier \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -Wall -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib" \\
  LIBS="-lncursesw"
`,
    install: `set -e
install -Dm755 bombardier "\${DESTDIR}\${PREFIX}/bin/bombardier"
install -Dm644 bombardier.6 "\${DESTDIR}\${PREFIX}/share/man/man6/bombardier.6"
install -Dm644 bdscore "\${DESTDIR}\${PREFIX}/var/games/bombardier/bdscore"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/bombardier" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v bombardier 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/bombardier" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/bombardier"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/bombardier" ]; then
  BIN_PATH="\${PREFIX}/bin/bombardier"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: bombardier executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
