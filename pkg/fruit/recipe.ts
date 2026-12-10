import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'fruit',
  version: '2.1',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c++'],
  description: 'Strong UCI chess engine\n Classic open-source UCI chess engine by Fabien Letouzey.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://www.fruitchess.com/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/debian/fruit.git#upstream/{version}.dfsg',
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
CXX="\${NDK_BIN}/\${CLANG_PREFIX}-clang++"
make -C src -j4 fruit \\
  CXX="\${CXX}" \\
  CXXFLAGS="\${CXXFLAGS} -O3 -fno-exceptions -fno-rtti -fstrict-aliasing" \\
  LDFLAGS="\${LDFLAGS} -lm"
`,
    install: `set -e
install -Dm755 src/fruit "\${DESTDIR}\${PREFIX}/bin/fruit"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/fruit" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v fruit 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/fruit" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/fruit"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/fruit" ]; then
  BIN_PATH="\${PREFIX}/bin/fruit"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: fruit executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')" || exit 1
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  printf 'uci\\nquit\\n' | env -u LD_LIBRARY_PATH "$BIN_PATH" | grep -q "uciok"
fi
`,
  },
});
