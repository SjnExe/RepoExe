import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'fathom',
  version: '1.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Syzygy endgame tablebase probing tool and library\n Probes Syzygy chess endgame tablebases from the command line.',
  license: 'MIT',
  homepage: 'https://github.com/jdart1/Fathom',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/jdart1/Fathom.git#v{version}',
  formats: ['apt'],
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
"\${CC}" \${CFLAGS} -O2 -Isrc src/tbprobe.c src/apps/fathom.c \${LDFLAGS} -o fathom
`,
    install: `install -Dm755 fathom "\${DESTDIR}\${PREFIX}/bin/fathom"
install -Dm644 src/tbprobe.h "\${DESTDIR}\${PREFIX}/include/tbprobe.h"
install -Dm644 src/tbconfig.h "\${DESTDIR}\${PREFIX}/include/tbconfig.h"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/fathom" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v fathom 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/fathom" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/fathom"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/fathom" ]; then
  BIN_PATH="\${PREFIX}/bin/fathom"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: fathom executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
