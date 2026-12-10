import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'an',
  version: '1.2',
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
    'Very fast anagram generator\n Generates anagrams for a phrase supplied by the user using a dictionary file.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://salsa.debian.org/pm/an',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/pm/an.git#{version}',
  formats: ['apt'],
  build_deps: ['libicu'],
  deps: ['libicu'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `set -e
sed -i "s|/usr/share/dict/words|\${PREFIX}/share/dict/words|g" an.h
grep -q "\${PREFIX}/share/dict/words" an.h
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
make -j4 an \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -Wall -I\${PREFIX}/include" \\
  CPPFLAGS="-D_BSD_SOURCE=1 -D_GNU_SOURCE=1 -I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib" \\
  LIBS="-licuuc"
`,
    install: `set -e
install -Dm755 an "\${DESTDIR}\${PREFIX}/bin/an"
install -Dm644 an.6 "\${DESTDIR}\${PREFIX}/share/man/man6/an.6"
if [ -f /usr/share/dict/words ]; then
  install -Dm644 /usr/share/dict/words "\${DESTDIR}\${PREFIX}/share/dict/words"
fi
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/an" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v an 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/an" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/an"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/an" ]; then
  BIN_PATH="\${PREFIX}/bin/an"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: an executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')" || exit 1
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
fi
`,
  },
});
