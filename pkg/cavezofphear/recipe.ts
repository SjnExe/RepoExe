import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'cavezofphear',
  version: '0.6.2',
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
    'Boulder Dash / Digger-like game for consoles and terminals\n Explore caves, collect diamonds, and dodge falling boulders in ncurses.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/AMDmi3/cavezofphear',
  maintainer: '@SjnExe',
  build_system: 'cmake',
  source: 'https://github.com/AMDmi3/cavezofphear.git#{version}',
  formats: ['apt'],
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    configure: `NDK="\${NDK:-/opt/android-ndk}"
ANDROID_ABI="arm64-v8a"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) ANDROID_ABI="arm64-v8a" ;;
  arm) ANDROID_ABI="armeabi-v7a" ;;
  x86_64) ANDROID_ABI="x86_64" ;;
  i686) ANDROID_ABI="x86" ;;
esac
cmake -B build -G Ninja \\
  -DCMAKE_TOOLCHAIN_FILE="\${NDK}/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI="\${ANDROID_ABI}" \\
  -DANDROID_PLATFORM=android-24 \\
  -DCMAKE_C_FLAGS="\${CFLAGS} -I\${PREFIX}/include" \\
  -DCMAKE_EXE_LINKER_FLAGS="\${LDFLAGS} -L\${PREFIX}/lib" \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCURSES_INCLUDE_PATH="\${PREFIX}/include" \\
  -DCURSES_CURSES_LIBRARY="\${PREFIX}/lib/libncursesw.so" \\
  -DCURSES_NCURSES_LIBRARY="\${PREFIX}/lib/libncursesw.so" \\
  -DSYSTEMWIDE=ON \\
  -DWITH_MANPAGE=OFF
`,
    make: `ninja -C build -j4
`,
    install: `set -e
DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/phear" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v phear 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/phear" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/phear"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/phear" ]; then
  BIN_PATH="\${PREFIX}/bin/phear"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: phear executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" || exit 1
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')" || exit 1
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --version >/dev/null
fi
`,
  },
});
