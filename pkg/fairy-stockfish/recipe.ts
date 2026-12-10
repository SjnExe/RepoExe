import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'fairy-stockfish',
  version: '14.0.1',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c++'],
  description:
    'Chess variant engine supporting UCI, XBoard, and USI\n Derived from Stockfish with support for Shogi, Xiangqi, Makruk, and fairy chess variants.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/fairy-stockfish/Fairy-Stockfish',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/fairy-stockfish/Fairy-Stockfish.git#fairy_sf_14_0_1_xq',
  formats: ['apt'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    prepare: `sed -i 's/-fexperimental-new-pass-manager//g' src/Makefile
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
SF_ARCH="general-64"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24"; SF_ARCH="armv8" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24"; SF_ARCH="armv7-neon" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24"; SF_ARCH="x86-64" ;;
  i686) CLANG_PREFIX="i686-linux-android24"; SF_ARCH="general-32" ;;
esac
CXX="\${NDK_BIN}/\${CLANG_PREFIX}-clang++"
TARGET_ARCH="" make -C src -j4 build \\
  ARCH="\${SF_ARCH}" \\
  COMP=gcc \\
  CXX="\${CXX}" \\
  EXTRACXXFLAGS="\${CXXFLAGS}" \\
  EXTRALDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -static-libstdc++"
`,
    install: `set -e
install -Dm755 src/stockfish "\${DESTDIR}\${PREFIX}/bin/fairy-stockfish"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/fairy-stockfish" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v fairy-stockfish 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/fairy-stockfish" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/fairy-stockfish"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/fairy-stockfish" ]; then
  BIN_PATH="\${PREFIX}/bin/fairy-stockfish"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: fairy-stockfish executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  printf 'uci\nquit\n' | env -u LD_LIBRARY_PATH "$BIN_PATH" >/dev/null
fi
`,
  },
});
