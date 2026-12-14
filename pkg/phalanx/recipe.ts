import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'phalanx',
  version: '25',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Chess playing program with adjustable strength\n XBoard-compatible chess engine featuring opening books and easy-level play.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/phalanx',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/p/phalanx/phalanx_{version}.orig.tar.gz',
  sha256: 'b3874d5dcd22c64626b2c955b18b27bcba3aa727855361a91eab57a6324b22dd',
  phases: {
    prepare: `sed -i "s|/usr/local/lib/phalanx|\${PREFIX}/share/games/phalanx|" phalanx.h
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
mkdir -p .o
make -f makefile -j4 \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -DGNUFUN" \\
  LDFLAGS="\${LDFLAGS}"
`,
    install: `install -Dm755 phalanx "\${DESTDIR}\${PREFIX}/bin/phalanx"
install -d "\${DESTDIR}\${PREFIX}/share/games/phalanx"
cp eco.phalanx pbook.phalanx sbook.phalanx "\${DESTDIR}\${PREFIX}/share/games/phalanx/"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/phalanx" 2>/dev/null || true
fi
`,
    test: elfTest('phalanx'),
  },
});
