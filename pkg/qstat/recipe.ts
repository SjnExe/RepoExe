import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'qstat',
  version: '2.18',
  revision: 0,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::toys', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Command-line tool for querying online game servers\n Displays real-time status of Quake, Half-Life, Unreal Tournament, and other game servers.',
  license: 'Artistic-1.0',
  homepage: 'https://github.com/Unity-Technologies/qstat',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/Unity-Technologies/qstat.git#v{version}',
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
TARGET_ARCH="" make -f Makefile.noauto -j4 \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -Dsysconfdir='\\"\${PREFIX}/etc\\"'" \\
  LDFLAGS="\${LDFLAGS}"
`,
    install: `set -e
install -Dm755 qstat "\${DESTDIR}\${PREFIX}/bin/qstat"
install -Dm644 qstat.cfg "\${DESTDIR}\${PREFIX}/etc/qstat.cfg"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/qstat" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v qstat 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/qstat" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/qstat"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/qstat" ]; then
  BIN_PATH="\${PREFIX}/bin/qstat"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: qstat executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null 2>&1
fi
`,
  },
});
