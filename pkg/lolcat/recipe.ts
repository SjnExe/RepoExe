import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'lolcat',
  version: '1.5',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::toys', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Colorful rainbow output filter in C\n High-speed C implementation of lolcat that adds 24-bit/256-color rainbow gradients to text.',
  license: 'WTFPL',
  homepage: 'https://github.com/jaseg/lolcat',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/jaseg/lolcat.git#v{version}',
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
make -j4 CC="\${CC}" CFLAGS="\${CFLAGS} -std=c11 -Wall -Wextra -O3 -Wno-sign-compare \${LDFLAGS}"
`,
    install: `install -Dm755 lolcat "\${DESTDIR}\${PREFIX}/bin/lolcat"
install -Dm755 censor "\${DESTDIR}\${PREFIX}/bin/censor"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/lolcat" 2>/dev/null || true
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/censor" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v lolcat 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/lolcat" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/lolcat"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/lolcat" ]; then
  BIN_PATH="\${PREFIX}/bin/lolcat"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: lolcat executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --version >/dev/null
fi
`,
  },
});
