import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'nbsdgames',
  version: '6.0.3',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: [
    'game::arcade',
    'game::puzzle',
    'interface::text-mode',
    'uitoolkit::ncurses',
    'role::program',
  ],
  description:
    'Collection of 20+ classic ncurses terminal games\n Includes nbsdgames launcher and namespaced nb* games such as nbsudoku, nbmines, and nbreversi.',
  license: 'CC0-1.0',
  homepage: 'https://github.com/abakh/nbsdgames',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/abakh/nbsdgames.git#v{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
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
export CFLAGS="\${CFLAGS} -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw"
export LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib"
make -C src -j4 \\
  CC="\${CC}" \\
  GAMES_DIR="\${PREFIX}/bin" \\
  SCORES_DIR="\${PREFIX}/var/games" \\
  MAN_DIR="\${PREFIX}/share/man/man6" \\
  nb
`,
    install: `set -e
make -C src \\
  DESTDIR="\${DESTDIR}" \\
  GAMES_DIR="\${PREFIX}/bin" \\
  SCORES_DIR="\${PREFIX}/var/games" \\
  MAN_DIR="\${PREFIX}/share/man/man6" \\
  nbinstall nbmanpages
mkdir -p "\${DESTDIR}\${PREFIX}/var/games"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/"* 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v nbsdgames 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/nbsdgames" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/nbsdgames"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/nbsdgames" ]; then
  BIN_PATH="\${PREFIX}/bin/nbsdgames"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: nbsdgames executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
