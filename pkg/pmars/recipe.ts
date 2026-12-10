import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'pmars',
  version: '0.9.5',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::programming', 'interface::x11', 'x11::application', 'role::program'],
  description:
    "Portable Memory Array Redcode Simulator (Core War)\n Official ICWS '94 Core War simulator and debugger with X11 core display.",
  license: 'GPL-2.0-or-later',
  homepage: 'http://www.koth.org/pmars/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://salsa.debian.org/games-team/pmars.git#upstream/{version}',
  formats: ['apt'],
  build_deps: ['libx11'],
  deps: ['libx11'],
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
sed -i '/@strip/d' src/Makefile
make -C src -j4 pmars \\
  CC="\${CC}" \\
  CFLAGS="\${CFLAGS} -O2 -DEXT94 -DXWINGRAPHX -DPERMUTATE -DRWLIMIT -I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS}" \\
  LIB="-L\${PREFIX}/lib -lX11"
`,
    install: `set -e
install -Dm755 src/pmars "\${DESTDIR}\${PREFIX}/bin/pmars"
if [ -f doc/pmars.6 ]; then
  install -Dm644 doc/pmars.6 "\${DESTDIR}\${PREFIX}/share/man/man6/pmars.6"
fi
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/pmars" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v pmars 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/pmars" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/pmars"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/pmars" ]; then
  BIN_PATH="\${PREFIX}/bin/pmars"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: pmars executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
