import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'crispy-doom',
  version: '7.2',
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
    'Limit-removing enhanced-resolution Doom source port\n Crispy Doom is a friendly fork of Chocolate Doom that provides a higher display resolution, removes the static limits of the Doom engine, and offers further optional visual, tactical and physical enhancements while remaining entirely config file, savegame, netplay and demo compatible with the original.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://github.com/fabiangreffrath/crispy-doom',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/fabiangreffrath/crispy-doom.git#crispy-doom-{version}',
  formats: ['apt'],
  build_deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'libpng', 'libsamplerate', 'fluidsynth'],
  deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'libpng', 'libsamplerate', 'fluidsynth'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) ANDROID_ABI="arm64-v8a" ;;
  arm) ANDROID_ABI="armeabi-v7a" ;;
  x86_64) ANDROID_ABI="x86_64" ;;
  i686) ANDROID_ABI="x86" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
cmake -S . -B build -G Ninja \\
  -DCMAKE_TOOLCHAIN_FILE="\${NDK:-/opt/android-ndk}/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI="\${ANDROID_ABI}" \\
  -DANDROID_PLATFORM=android-24 \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH="\${PREFIX}" \\
  -DCMAKE_PREFIX_PATH="\${PREFIX}" \\
  -DSDL2_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_LIBRARY="\${PREFIX}/lib/libSDL2.so" \\
  -DCMAKE_C_FLAGS="-DSDL_MAIN_HANDLED"
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  for bin in crispy-doom crispy-doom-setup crispy-heretic crispy-heretic-setup crispy-hexen crispy-hexen-setup crispy-strife crispy-strife-setup crispy-server; do
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${bin}" 2>/dev/null || true
  done
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/crispy-doom" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/crispy-doom"
elif [ -x "\${PREFIX}/bin/crispy-doom" ]; then
  BIN_PATH="\${PREFIX}/bin/crispy-doom"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: crispy-doom executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
ELF_MACHINE="$(printf '%s\\n' "$ELF_HDR" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2; exit}')"
HOST_ARCH="$(uname -m)"
if { [ "$HOST_ARCH" = "x86_64" ] && printf '%s' "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && printf '%s' "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" -h >/dev/null 2>&1 || true
fi
`,
  },
});
