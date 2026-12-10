import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'empire',
  version: '1.23',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::strategy', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'War game of the century (VMS Empire)\n A turn-based strategy war game played on a grid of cities, oceans, and continents.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://gitlab.com/esr/vms-empire',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://gitlab.com/esr/vms-empire.git#{version}',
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
make -j4 vms-empire \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -Wall -Wno-format-security -Wno-unused-parameter -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw" \\
  LIBS="\${LDFLAGS} -L\${PREFIX}/lib -lncursesw"
`,
    install: `set -e
install -Dm755 vms-empire "\${DESTDIR}\${PREFIX}/bin/vms-empire"
ln -sf vms-empire "\${DESTDIR}\${PREFIX}/bin/empire"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/vms-empire" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v vms-empire 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/vms-empire" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/vms-empire"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/vms-empire" ]; then
  BIN_PATH="\${PREFIX}/bin/vms-empire"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: vms-empire executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
