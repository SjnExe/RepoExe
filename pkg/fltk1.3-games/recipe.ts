import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'fltk1.3-games',
  version: '1.3.9',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::board', 'game::puzzle', 'uitoolkit::fltk', 'interface::x11', 'role::program'],
  description:
    'FLTK example games (blocks, checkers, sudoku)\n This package provides the classic example games bundled with FLTK 1.3:\n blocks (a Tetris-like game), checkers, and sudoku.',
  license: 'LGPL-2.0-or-later',
  homepage: 'https://www.fltk.org/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/fltk/fltk.git#release-{version}',
  formats: ['apt'],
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
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TRIPLE="aarch64-linux-android24" ;;
  arm) TRIPLE="armv7a-linux-androideabi24" ;;
  x86_64) TRIPLE="x86_64-linux-android24" ;;
  i686) TRIPLE="i686-linux-android24" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
CXX="\${NDK_BIN}/\${TRIPLE}-clang++"
mkdir -p build_games
for game in blocks checkers sudoku; do
  "$CXX" -O2 -I"\${PREFIX}/include" -L"\${PREFIX}/lib" \\
    "test/\${game}.cxx" -o "build_games/\${game}" \\
    -lfltk -lfltk_images -lX11 -lm
done
`,
    install: `for game in blocks checkers sudoku; do
  install -Dm755 "build_games/\${game}" "\${DESTDIR}\${PREFIX}/bin/\${game}"
  if command -v termux-elf-cleaner >/dev/null 2>&1; then
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${game}" 2>/dev/null || true
  fi
done
`,
    test: `for game in blocks checkers sudoku; do
  BIN_PATH=""
  if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/\${game}" ]; then
    BIN_PATH="\${DESTDIR}\${PREFIX}/bin/\${game}"
  elif [ -x "\${PREFIX}/bin/\${game}" ]; then
    BIN_PATH="\${PREFIX}/bin/\${game}"
  fi
  if [ -z "$BIN_PATH" ]; then
    echo "Error: \${game} executable not found in staged package or PREFIX" >&2
    exit 1
  fi
  ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
  echo "$ELF_HDR"
done
`,
  },
});
