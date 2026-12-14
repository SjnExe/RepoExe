import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'scottfree',
  version: '1.14',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::adventure', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Interpreter for Scott Adams format adventure games\n Plays classic Scott Adams text adventure games (.dat) in the terminal.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/scottfree',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/s/scottfree/scottfree_{version}.orig.tar.gz',
  sha256: '13117ab3023245a095186ad769c4feffa45c4c3c0e891d9d738bcae87d995ddb',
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
"\${CC}" \${CFLAGS} -O2 -std=gnu89 -Wno-error=implicit-int -Wno-error=implicit-function-declaration \\
  -I"\${PREFIX}/include" -I"\${PREFIX}/include/ncursesw" \\
  ScottCurses.c \\
  \${LDFLAGS} -L"\${PREFIX}/lib" -Wl,-rpath="\${PREFIX}/lib" -lncursesw \\
  -o ScottCurses
`,
    install: `install -Dm755 ScottCurses "\${DESTDIR}\${PREFIX}/bin/scottfree"
ln -sf scottfree "\${DESTDIR}\${PREFIX}/bin/ScottCurses"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/scottfree" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v scottfree 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/scottfree" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/scottfree"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/scottfree" ]; then
  BIN_PATH="\${PREFIX}/bin/scottfree"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: scottfree executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
