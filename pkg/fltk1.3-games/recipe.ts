import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'fltk1.3-games',
  version: '1.3.9',
  revision: 2,
  auto_update: false,
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::board', 'game::puzzle', 'uitoolkit::fltk', 'interface::x11', 'role::program'],
  description:
    'FLTK example games (blocks, checkers, sudoku)\n This package provides the classic example games bundled with FLTK 1.3:\n blocks (a Tetris-like game), checkers, and sudoku.',
  license: 'LGPL-2.0-or-later',
  homepage: 'https://www.fltk.org/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/fltk/fltk.git#release-{version}',
  build_deps: ['fltk', 'libx11'],
  deps: ['fltk', 'libx11'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `echo "No configure needed for standalone FLTK test games"
`,
    make: `set -e
NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TRIPLE="aarch64-linux-android24" ;;
  arm) TRIPLE="armv7a-linux-androideabi24" ;;
  x86_64) TRIPLE="x86_64-linux-android24" ;;
  i686) TRIPLE="i686-linux-android24" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
CXX="\${NDK_BIN}/\${TRIPLE}-clang++"
mkdir -p build_games
: > build_games/config.h
for game in blocks checkers sudoku; do
  "$CXX" -O2 -Ibuild_games -I"\${PREFIX}/include" -L"\${PREFIX}/lib" \\
    -Wl,-rpath="\${PREFIX}/lib" \\
    "test/\${game}.cxx" -o "build_games/\${game}" \\
    -lfltk -lfltk_images -lX11 -lm
done
`,
    install: `set -e
for game in blocks checkers sudoku; do
  dest_name="$game"
  if [ "$game" = "sudoku" ]; then
    dest_name="fltk-sudoku"
  fi
  install -Dm755 "build_games/\${game}" "\${DESTDIR}\${PREFIX}/bin/\${dest_name}"
  if command -v termux-elf-cleaner >/dev/null 2>&1; then
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${dest_name}" 2>/dev/null || true
  fi
done
`,
    test: [elfTest('blocks'), elfTest('checkers'), elfTest('fltk-sudoku')].join('\n'),
  },
});
