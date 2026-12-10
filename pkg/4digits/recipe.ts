import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: '4digits',
  version: '1.1.4',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::puzzle', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Guess-the-number puzzle game\n A terminal version of the classic Bulls and Cows code-breaking game.',
  license: 'GPL-2.0-only',
  homepage: 'https://github.com/fossilet/4digits',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/fossilet/4digits.git#v{version}',
  formats: ['apt'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
"\${CC}" \${CFLAGS} -Wall -std=c99 -D_GNU_SOURCE 4digits-text.c -o 4digits \${LDFLAGS}
`,
    install: `set -e
install -Dm755 4digits "\${DESTDIR}\${PREFIX}/bin/4digits"
install -Dm644 4digits.6 "\${DESTDIR}\${PREFIX}/share/man/man6/4digits.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/4digits" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v 4digits 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/4digits" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/4digits"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/4digits" ]; then
  BIN_PATH="\${PREFIX}/bin/4digits"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: 4digits executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --version 2>&1 | grep -q "4digits"
fi
`,
  },
});
