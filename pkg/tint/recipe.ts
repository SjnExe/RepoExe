import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'tint',
  version: '0.11',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::tetris', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'TINT Is Not Tetris — classic ncurses Tetris clone\n A faithful clone of the original Tetris game for the terminal.',
  license: 'BSD-3-Clause',
  homepage: 'https://tracker.debian.org/pkg/tint',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/t/tint/tint_{version}.tar.xz',
  sha256: 'c0e57d77e15777885f6c65ea675ca85b7bc89da25aae72ceb81a2321b6b7734b',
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
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
make -j4 \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -Wall -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw" \\
  CPPFLAGS="-DSCOREFILE=\\"\${PREFIX}/var/games/tint.scores\\"" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib" \\
  LDLIBS="-lncursesw"
`,
    install: `install -Dm755 tint "\${DESTDIR}\${PREFIX}/bin/tint"
install -Dm644 tint.6 "\${DESTDIR}\${PREFIX}/share/man/man6/tint.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/tint" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v tint 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/tint" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/tint"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/tint" ]; then
  BIN_PATH="\${PREFIX}/bin/tint"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: tint executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
