import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'netris',
  version: '0.52',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'tui',
  tags: [
    'game::tetris',
    'interface::text-mode',
    'uitoolkit::ncurses',
    'role::program',
    'network::client',
  ],
  description:
    'Free networked version of Tetris\n Supports single-player, two-player over TCP/IP, and robot AI opponents.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/netris',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/n/netris/netris_{version}.orig.tar.gz',
  sha256: '8bc770ebb2c3ead1611ca7a1a2f3d833e169536c78d53b3fcf49381164ee9706',
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  phases: {
    prepare: `sed -i 's|"s/-LFLAGS-/$LFLAGS/g"|"s\\|-LFLAGS-\\|$LFLAGS\\|g"|g; s|"s/-COPT-/$COPT/g"|"s\\|-COPT-\\|$COPT\\|g"|g; s|"s/-CEXTRA-/$CEXTRA/g"|"s\\|-CEXTRA-\\|$CEXTRA\\|g"|g; s|"s/-LEXTRA-/$LEXTRA/g"|"s\\|-LEXTRA-\\|$LEXTRA\\|g"|g; s|"s/-CC-/$CC/g"|"s\\|-CC-\\|$CC\\|g"|g' Configure
`,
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
./Configure --cc "\${CC}" \\
  --copt "\${CFLAGS} -O2 -std=gnu89 -Wno-error=implicit-int -Wno-error=implicit-function-declaration -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw" \\
  --lextra "\${LDFLAGS} -L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib -lncursesw"
make -j4
`,
    install: `install -Dm755 netris "\${DESTDIR}\${PREFIX}/bin/netris"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/netris" 2>/dev/null || true
fi
`,
    test: elfTest('netris'),
  },
});
