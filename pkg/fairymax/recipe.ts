import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'fairymax',
  version: '5.0b',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'XBoard chess and chess-variant engine\n Plays chess and many variants (shatranj, courier, makruk, xiangqi) via XBoard protocol.',
  license: 'MIT',
  homepage: 'https://home.hccnet.nl/h.g.muller/CVfairy.html',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/f/fairymax/fairymax_{version}.orig.tar.gz',
  sha256: '3e36ba168aa10179225f8dd6953d1c39c4cd4526572765b2e9c77717efe3e52f',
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
make -j4 fairymax shamax maxqi \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -std=gnu89 -Wno-error=implicit-int -Wno-error=int-conversion -Wno-error=implicit-function-declaration" \\
  LDFLAGS="\${LDFLAGS}" \\
  prefix="\${PREFIX}" \\
  fairydir="\${PREFIX}/share/games/fairymax"
`,
    install: `set -e
for bin in fairymax shamax maxqi; do
  install -Dm755 "$bin" "\${DESTDIR}\${PREFIX}/bin/$bin"
  if command -v termux-elf-cleaner >/dev/null 2>&1; then
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/$bin" 2>/dev/null || true
  fi
done
install -d "\${DESTDIR}\${PREFIX}/share/games/fairymax"
cp data/*.ini data/*.hash "\${DESTDIR}\${PREFIX}/share/games/fairymax/"
`,
    test: `for bin in fairymax shamax maxqi; do
  BIN_PATH="$(command -v "$bin" 2>/dev/null || true)"
  if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/$bin" ]; then
    BIN_PATH="\${DESTDIR}\${PREFIX}/bin/$bin"
  elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/$bin" ]; then
    BIN_PATH="\${PREFIX}/bin/$bin"
  fi
  if [ -z "$BIN_PATH" ]; then
    echo "Error: $bin executable not found" >&2
    exit 1
  fi
  env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
done
`,
  },
});
