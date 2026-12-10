import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'randtype',
  version: '1.13',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::toys', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Semi-random text-outputter that mimics human typing\n Outputs text from files or stdin with randomized character delays and optional typos.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://bjk.sourceforge.net/randtype/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/r/randtype/randtype_{version}.orig.tar.gz',
  sha256: '8a5a3757c6b4b1716d1566008df9c6a33cc439a194ad77c1e6d9f34ef00aa953',
  formats: ['apt'],
  build_deps: ['zlib'],
  deps: ['zlib'],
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
make -j4 randtype \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -Wall -O2 -I\${PREFIX}/include" \\
  LIBS="\${LDFLAGS} -L\${PREFIX}/lib -lz"
`,
    install: `set -e
install -Dm755 randtype "\${DESTDIR}\${PREFIX}/bin/randtype"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/randtype" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v randtype 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/randtype" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/randtype"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/randtype" ]; then
  BIN_PATH="\${PREFIX}/bin/randtype"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: randtype executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  OUT="$(env -u LD_LIBRARY_PATH "$BIN_PATH" -h 2>&1 || true)"
  echo "$OUT" | grep -q "^Usage:"
fi
`,
  },
});
