import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'sudoku',
  version: '1.0.5',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::puzzle', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Console-based Sudoku board generator and solver\n Interactive ncurses Sudoku game with hints, board generation, and solving.',
  license: 'Unlicense',
  homepage: 'https://github.com/cinemast/sudoku',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/cinemast/sudoku.git#v{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `set -e
sed -i 's/static FILE default_template_file;/static char default_template_buf[64];\\n#define default_template_file (*(FILE *)default_template_buf)/' sudoku.c
grep -q default_template_buf sudoku.c
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
"\${CC}" \${CFLAGS} -DTEMPLATE="\\"\${PREFIX}/share/sudoku/template\\"" -I"\${PREFIX}/include" -I"\${PREFIX}/include/ncursesw" sudoku.c -o sudoku \${LDFLAGS} -L"\${PREFIX}/lib" -lncursesw
`,
    install: `set -e
install -Dm755 sudoku "\${DESTDIR}\${PREFIX}/bin/sudoku"
install -Dm644 template "\${DESTDIR}\${PREFIX}/share/sudoku/template"
install -Dm644 sudoku.6 "\${DESTDIR}\${PREFIX}/share/man/man6/sudoku.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/sudoku" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/sudoku" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/sudoku"
elif [ -x "\${PREFIX}/bin/sudoku" ]; then
  BIN_PATH="\${PREFIX}/bin/sudoku"
else
  BIN_PATH="$(command -v sudoku 2>/dev/null || true)"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: sudoku executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')" || exit 1
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  TMP_DIR="$(mktemp -d)"
  trap 'rm -rf "$TMP_DIR"' EXIT
  OUT="$(cd "$TMP_DIR" && "$BIN_PATH" -w 2>&1 || true)"
  if [ ! -f "$TMP_DIR/template" ] && ! echo "$OUT" | grep -q "cannot be redirected"; then
    echo "$OUT" >&2
    exit 1
  fi
fi
`,
  },
});
