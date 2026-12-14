import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'mancala',
  version: '1.0.3',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'cli',
  tags: ['game::board', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Implementation of the simple board game called Mancala\n Play Mancala in the terminal against a minimax AI opponent.',
  license: 'Artistic-1.0',
  homepage: 'https://tracker.debian.org/pkg/mancala',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/m/mancala/mancala_{version}.orig.tar.gz',
  sha256: 'ca9fcacb687caea88a16d8ed0eacbbcc96235d591764c3ed92e9843a5f64eee8',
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
make -j4 mancala \\
  CC="\${CC}" \\
  CCOPT="\${CFLAGS} -O2 -Wall -I. -DVERSION=\\"1.0.3\\"" \\
  LDOPT="\${LDFLAGS}"
`,
    install: `install -Dm755 mancala "\${DESTDIR}\${PREFIX}/bin/mancala"
install -Dm644 mancala.6 "\${DESTDIR}\${PREFIX}/share/man/man6/mancala.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/mancala" 2>/dev/null || true
fi
`,
    test: elfTest('mancala'),
  },
});
