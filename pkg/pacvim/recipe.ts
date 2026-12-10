import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'pacvim',
  version: '1.1.1',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::arcade', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Learn Vim movement commands in a Pac-Man style terminal game\n Navigate mazes using Vim motions while avoiding ghosts.',
  license: 'GPL-3.0-only',
  homepage: 'https://github.com/jmoon018/PacVim',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/jmoon018/PacVim.git#v{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `sed -i 's/<cursesw.h>/<curses.h>/g' src/*.h src/*.cpp
sed -i 's/\$(CXX) -M/\$(CXX) \$(CFLAGS) -M/' Makefile
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CXX="\${NDK_BIN}/\${CLANG_PREFIX}-clang++"
make -j4 \\
  CXX="\${CXX}" \\
  PREFIX="\${PREFIX}" \\
  CFLAGS="\${CXXFLAGS} -std=c++11 -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw -DMAPS_LOCATION='\\"\${PREFIX}/share/pacvim-maps\\"'" \\
  LFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -lncursesw -static-libstdc++"
`,
    install: `set -e
install -Dm755 pacvim "\${DESTDIR}\${PREFIX}/bin/pacvim"
mkdir -p "\${DESTDIR}\${PREFIX}/share/pacvim-maps"
cp -r maps/. "\${DESTDIR}\${PREFIX}/share/pacvim-maps/"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/pacvim" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v pacvim 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/pacvim" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/pacvim"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/pacvim" ]; then
  BIN_PATH="\${PREFIX}/bin/pacvim"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: pacvim executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
