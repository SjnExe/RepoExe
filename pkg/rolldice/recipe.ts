import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'rolldice',
  version: '1.16',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::rpg', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Virtual dice roller for tabletop RPGs\n Evaluates standard RPG dice notation strings such as 3d6 or 4d8+2s1 from the command line.',
  license: 'GPL-2.0-only',
  homepage: 'https://github.com/sstrickl/rolldice',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/sstrickl/rolldice.git#v{version}',
  formats: ['apt'],
  build_deps: ['readline'],
  deps: ['readline'],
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
make -j4 \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib"
`,
    install: `set -e
install -Dm755 rolldice "\${DESTDIR}\${PREFIX}/bin/rolldice"
install -Dm644 rolldice.6 "\${DESTDIR}\${PREFIX}/share/man/man6/rolldice.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/rolldice" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v rolldice 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/rolldice" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/rolldice"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/rolldice" ]; then
  BIN_PATH="\${PREFIX}/bin/rolldice"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: rolldice executable not found" >&2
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
