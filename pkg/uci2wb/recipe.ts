import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'uci2wb',
  version: '4.1+git200714',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'XBoard/WinBoard adapter for UCI/USI/UCCI chess engines\n Protocol adapter enabling UCI, USI (Shogi), and UCCI (Xiangqi) engines to run under XBoard.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://packages.debian.org/sid/uci2wb',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/u/uci2wb/uci2wb_{version}.orig.tar.gz',
  sha256: '38390b5f07e24c0897a59f4c8de0e6b59e849e036d7a71171a0410e79545c9ee',
  formats: ['apt'],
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
sed -i '63s|^|// |' UCI2WB.c
make -j4 uci2wb \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -Wall -Wno-parentheses" \\
  LDFLAGS="\${LDFLAGS} -pthread"
`,
    install: `set -e
install -Dm755 uci2wb "\${DESTDIR}\${PREFIX}/bin/uci2wb"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/uci2wb" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v uci2wb 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/uci2wb" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/uci2wb"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/uci2wb" ]; then
  BIN_PATH="\${PREFIX}/bin/uci2wb"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: uci2wb executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
