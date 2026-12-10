import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'prboom-plus',
  version: '2.6.66',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Enhanced Doom source port based on PrBoom\n PrBoom+ is a Doom source port developed from the original PrBoom project with uncapped framerate, high resolution, OpenGL rendering, and demo compatibility.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://github.com/coelckers/prboom-plus',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/coelckers/prboom-plus.git#v{version}',
  formats: ['apt'],
  build_deps: [
    'sdl2',
    'sdl2-image',
    'sdl2-mixer',
    'sdl2-net',
    'zlib',
    'libmad',
    'fluidsynth',
    'libvorbis',
    'portmidi',
    'mesa',
    'libglvnd-dev',
  ],
  deps: [
    'sdl2',
    'sdl2-image',
    'sdl2-mixer',
    'sdl2-net',
    'zlib',
    'libmad',
    'fluidsynth',
    'libvorbis',
    'portmidi',
    'mesa',
  ],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
# Build host rdatawad tool for cross-compilation
cmake -S prboom2 -B host-build -G Ninja \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \\
  -DSDL2_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_LIBRARY="\${PREFIX}/lib/libSDL2.so"
ninja -C host-build rdatawad

case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) ANDROID_ABI="arm64-v8a" ;;
  arm) ANDROID_ABI="armeabi-v7a" ;;
  x86_64) ANDROID_ABI="x86_64" ;;
  i686) ANDROID_ABI="x86" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
cmake -S prboom2 -B build -G Ninja \\
  -DCMAKE_TOOLCHAIN_FILE="\${NDK:-/opt/android-ndk}/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI="\${ANDROID_ABI}" \\
  -DANDROID_PLATFORM=android-24 \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH="\${PREFIX}" \\
  -DCMAKE_PREFIX_PATH="\${PREFIX}" \\
  -DSDL2_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_LIBRARY="\${PREFIX}/lib/libSDL2.so" \\
  -DSDL2_NET_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_NET_LIBRARY="\${PREFIX}/lib/libSDL2_net.so" \\
  -DCMAKE_C_FLAGS="-DSDL_MAIN_HANDLED" \\
  -DCMAKE_CXX_FLAGS="-DSDL_MAIN_HANDLED" \\
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \\
  -DIMPORT_EXECUTABLES="\${PWD}/host-build/ImportExecutables.cmake"
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  for bin in prboom-plus prboom-plus-game-server; do
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${bin}" 2>/dev/null || true
  done
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/prboom-plus" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/prboom-plus"
elif [ -x "\${PREFIX}/bin/prboom-plus" ]; then
  BIN_PATH="\${PREFIX}/bin/prboom-plus"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: prboom-plus executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
ELF_MACHINE="$(printf '%s\\n' "$ELF_HDR" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2; exit}')"
HOST_ARCH="$(uname -m)"
if { [ "$HOST_ARCH" = "x86_64" ] && printf '%s' "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && printf '%s' "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  if [ -e "\${PREFIX}/lib/libSDL2.so" ]; then
    LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" -help >/dev/null
  fi
fi
`,
  },
});
