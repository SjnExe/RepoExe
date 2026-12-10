import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'wordplay',
  version: '9.0.1',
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
    'Anagram generator\n Generates anagrams of words or phrases using a built-in or custom word list.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/mendelmunkis/wordplay',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/mendelmunkis/wordplay.git#{version}',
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
sed -i "s|\\"words721.txt\\"|\\"\${PREFIX}/share/wordplay/words721.txt\\"|g" wordplay.c
grep -q "\${PREFIX}/share/wordplay/words721.txt" wordplay.c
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
make -f makefile -j4 wordplay \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib"
`,
    install: `set -e
install -Dm755 wordplay "\${DESTDIR}\${PREFIX}/bin/wordplay"
if [ -f words721.txt ]; then
  install -Dm644 words721.txt "\${DESTDIR}\${PREFIX}/share/wordplay/words721.txt"
fi
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/wordplay" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v wordplay 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/wordplay" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/wordplay"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/wordplay" ]; then
  BIN_PATH="\${PREFIX}/bin/wordplay"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: wordplay executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
