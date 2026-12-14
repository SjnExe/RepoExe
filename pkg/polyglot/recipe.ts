import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'polyglot',
  version: '2.0.4+git20210322',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Chess engine protocol adaptor and opening book tool\n Translates between UCI and XBoard chess protocols and manages Polyglot opening books.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/polyglot',
  maintainer: '@SjnExe',
  build_system: 'autotools',
  source: 'http://deb.debian.org/debian/pool/main/p/polyglot/polyglot_{version}.orig.tar.gz',
  sha256: 'c4fda7a139e5b0165d22c0d6365dd600448955667ca58090586c58588e6a4581',
  formats: ['apt'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    configure: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24"; HOST_TRIPLE="aarch64-linux-android" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24"; HOST_TRIPLE="arm-linux-androideabi" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24"; HOST_TRIPLE="x86_64-linux-android" ;;
  i686) CLANG_PREFIX="i686-linux-android24"; HOST_TRIPLE="i686-linux-android" ;;
esac
export CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
export CFLAGS="\${CFLAGS} -O2"
./configure --host="\${HOST_TRIPLE}" --prefix="\${PREFIX}"
`,
    make: `make -j4
`,
    install: `make DESTDIR="\${DESTDIR}" install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/polyglot" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v polyglot 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/polyglot" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/polyglot"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/polyglot" ]; then
  BIN_PATH="\${PREFIX}/bin/polyglot"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: polyglot executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
