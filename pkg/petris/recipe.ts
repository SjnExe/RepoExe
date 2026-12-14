import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'petris',
  version: '1.0.1',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'tui',
  tags: ['game::tetris', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    "Peter's Tetris — fast ncurses Tetris clone\n Features highscores, next-piece preview, and customizable keybindings.",
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/petris',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/p/petris/petris_{version}.orig.tar.gz',
  sha256: '33f6f0e929262314e0ab1ed81f0ad85224285398238eadcada0d5d9faa8d4dde',
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  phases: {
    prepare: `sed -i "s|/var/local/petris/highscores|\${PREFIX}/var/games/petris.scores|" config.h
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
"\${CC}" \${CFLAGS} -Wall -I"\${PREFIX}/include" -I"\${PREFIX}/include/ncursesw" \\
  main.c game.c highscore.c \\
  \${LDFLAGS} -L"\${PREFIX}/lib" -Wl,-rpath="\${PREFIX}/lib" -lncursesw \\
  -o petris
`,
    install: `install -Dm755 petris "\${DESTDIR}\${PREFIX}/bin/petris"
install -Dm644 petris.6 "\${DESTDIR}\${PREFIX}/share/man/man6/petris.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/petris" 2>/dev/null || true
fi
`,
    test: elfTest('petris'),
  },
});
