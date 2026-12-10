import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'filters',
  version: '2.56',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::toys', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Collection of amusing text filters\n Includes b1ff, chef, cockney, eleet, fanboy, fudd, jethro, jive, kenny, kraut, ky00te, LOLCAT, nethackify, newspeak, nyc, pirate, rasterman, scramble, scottish, spammer, studly, uniencode, and upside-down.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://joeyh.name/code/filters/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/games-team/filters.git#upstream/{version}',
  formats: ['apt'],
  deps: ['perl'],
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
AR="\${NDK_BIN}/llvm-ar"
printf 'extern int yylex(void);\\nint main(void) { while (yylex()); return 0; }\\n' > _fl_main.c
printf 'int yywrap(void) { return 1; }\\n' > _fl_yywrap.c
"\${CC}" \${CFLAGS} -c _fl_main.c -o _fl_main.o
"\${CC}" \${CFLAGS} -c _fl_yywrap.c -o _fl_yywrap.o
"\${AR}" rcs libfl.a _fl_main.o _fl_yywrap.o
make \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -Wno-error=implicit-int -Wno-error=implicit-function-declaration" \\
  LDFLAGS="\${LDFLAGS} -L$(pwd)"
`,
    install: `set -e
BUILD_BINS="jethro kraut cockney jive nyc ken ky00te newspeak nethackify scramble"
SCRIPT_BINS="eleet b1ff chef jibberish upside-down rasterman studly fudd censor spammer uniencode pirate kenny scottish fanboy LOLCAT"
for bin in $BUILD_BINS; do
  install -Dm755 "$bin" "\${DESTDIR}\${PREFIX}/bin/$bin"
  if command -v termux-elf-cleaner >/dev/null 2>&1; then
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/$bin" 2>/dev/null || true
  fi
done
for bin in $SCRIPT_BINS; do
  install -Dm755 "$bin" "\${DESTDIR}\${PREFIX}/bin/$bin"
  sed -i "1s|^#!/usr/bin/perl|#!/data/data/com.termux/files/usr/bin/perl|" "\${DESTDIR}\${PREFIX}/bin/$bin"
done
install -Dm644 filters.6 "\${DESTDIR}\${PREFIX}/share/man/man6/filters.6"
`,
    test: `for bin in jethro cockney kenny chef; do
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
done
`,
  },
});
