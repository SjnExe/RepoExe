import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'freesweep',
  version: '1.0.2',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::puzzle', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Console Minesweeper game using ncurses\n Fast, configurable Minesweeper clone for terminals with vi-style navigation.',
  license: 'GPL-2.0-only',
  homepage: 'https://github.com/rwestlund/freesweep',
  maintainer: '@SjnExe',
  build_system: 'autotools',
  source: 'https://github.com/rwestlund/freesweep.git#v{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `for f in config.sub config.guess; do
  for src in "/usr/share/misc/$f" /usr/share/automake-*/"$f"; do
    if [ -f "$src" ]; then
      cp -f "$src" "$f"
      break
    fi
  done
done
if ! sh ./config.sub x86_64-unknown-linux-gnu >/dev/null 2>&1; then
  printf '#!/bin/sh\necho "$1"\n' > config.sub
  chmod +x config.sub
fi
if ! sh ./config.guess >/dev/null 2>&1; then
  printf '#!/bin/sh\necho "x86_64-unknown-linux-gnu"\n' > config.guess
  chmod +x config.guess
fi
`,
    configure: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
TARGET_TUPLE="aarch64-linux-android"
CLANG_PREFIX="aarch64-linux-android24"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TARGET_TUPLE="aarch64-unknown-linux-gnu"; CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) TARGET_TUPLE="arm-unknown-linux-gnueabi"; CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) TARGET_TUPLE="x86_64-unknown-linux-gnu"; CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) TARGET_TUPLE="i686-unknown-linux-gnu"; CLANG_PREFIX="i686-linux-android24" ;;
esac
export CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
export AR="\${NDK_BIN}/llvm-ar"
export RANLIB="\${NDK_BIN}/llvm-ranlib"
export CFLAGS="\${CFLAGS} -I\${PREFIX}/include"
export LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib"
export ac_cv_func_malloc_0_nonnull=yes
export ac_cv_func_realloc_0_nonnull=yes
./configure \\
  --build=i686-pc-linux-gnu \\
  --host="\${TARGET_TUPLE}" \\
  --prefix="\${PREFIX}" \\
  --with-ncurses-include-dir="\${PREFIX}/include" \\
  --with-prefsdir="\${PREFIX}/etc" \\
  --with-scoresdir="\${PREFIX}/var/games"
`,
    make: `TARGET_ARCH="" make -j4
`,
    install: `install -Dm755 freesweep "\${DESTDIR}\${PREFIX}/bin/freesweep"
install -Dm644 sweeprc "\${DESTDIR}\${PREFIX}/etc/sweeprc"
install -Dm644 freesweep.6 "\${DESTDIR}\${PREFIX}/share/man/man6/freesweep.6"
mkdir -p "\${DESTDIR}\${PREFIX}/var/games"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/freesweep" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v freesweep 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/freesweep" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/freesweep"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/freesweep" ]; then
  BIN_PATH="\${PREFIX}/bin/freesweep"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: freesweep executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
