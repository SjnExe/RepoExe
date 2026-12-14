import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'sjeng',
  version: '11.2',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Chess program that plays standard chess and variants\n Supports XBoard protocol, crazyhouse, bughouse, suicide, and losers chess.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/sjeng',
  maintainer: '@SjnExe',
  build_system: 'autotools',
  source: 'http://deb.debian.org/debian/pool/main/s/sjeng/sjeng_{version}.orig.tar.gz',
  sha256: 'b4538d225bdcacd788df4be00f585d279e51ae899974be23baff44f385b151de',
  build_deps: ['gdbm'],
  deps: ['gdbm'],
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
export CPPFLAGS="-I\${PREFIX}/include"
export CFLAGS="\${CFLAGS} -O2 -fcommon -std=gnu89 -Wno-error=implicit-int -Wno-error=implicit-function-declaration -I\${PREFIX}/include"
export LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib"
autoreconf -fi || true
./configure --host="\${HOST_TRIPLE}" --prefix="\${PREFIX}"
`,
    make: `make -j4
`,
    install: `make DESTDIR="\${DESTDIR}" install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/sjeng" 2>/dev/null || true
fi
`,
    test: elfTest('sjeng'),
  },
});
