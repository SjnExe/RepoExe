import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'performous',
  version: '1.3.1',
  revision: 3,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Karaoke, band, and dancing game\n Performous is an open-source karaoke, band, and dancing game supporting user-supplied songs, pitch detection, MIDI instruments, and OpenGL graphics.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://performous.org/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/performous/performous.git#{version}',
  build_deps: [
    'aubio',
    'boost',
    'boost-headers',
    'ffmpeg',
    'fmt',
    'fontconfig',
    'glib',
    'glm',
    'libcairo',
    'libepoxy',
    'libglibmm-2.68',
    'libglvnd',
    'libglvnd-dev',
    'libicu',
    'libjpeg-turbo',
    'libpng',
    'librsvg',
    'libsigc++-3.0',
    'libxml++-5.0',
    'mesa',
    'nlohmann-json',
    'pango',
    'portaudio',
    'portmidi',
    'sdl2',
    'zlib',
  ],
  deps: [
    'aubio',
    'boost',
    'ffmpeg',
    'fmt',
    'fontconfig',
    'glib',
    'libcairo',
    'libepoxy',
    'libglibmm-2.68',
    'libglvnd',
    'libicu',
    'libjpeg-turbo',
    'libpng',
    'librsvg',
    'libsigc++-3.0',
    'libxml++-5.0',
    'mesa',
    'pango',
    'portaudio',
    'portmidi',
    'sdl2',
    'zlib',
  ],
  resources: {
    zram: 0,
    tmpfs: 4,
  },
  phases: {
    prepare: `find . -name CMakeLists.txt -exec sed -i -E 's/-Werror([^=[:alnum:]_-]|$)/\\1/g' {} +
sed -i 's/\\(find_path(\${PREFIX}_INCLUDE_DIR .*\\))/\\1 NO_CMAKE_FIND_ROOT_PATH)/' cmake/Modules/LibFetchMacros.cmake
`,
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
  -DPERFORMOUS_VERSION="\${PKG_VERSION:-1.3.1}" \\
  -DPERFORMOUS_WERROR=OFF \\
  -DENABLE_WEBSERVER=OFF \\
  -DENABLE_WEBCAM=OFF \\
  -DENABLE_MIDI=ON \\
  -DUSE_BOOST_FS=OFF \\
  -DSDL2_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_LIBRARY="\${PREFIX}/lib/libSDL2.so" \\
  -DCMAKE_CXX_FLAGS="-Wno-error -DSDL_MAIN_HANDLED"
if [ -f build/game/ced-src-src/util/string_util.h ]; then
  sed -i 's/inline void\\* memrchr(/inline void* ced_memrchr_unused(/' build/game/ced-src-src/util/string_util.h
fi
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/performous" 2>/dev/null || true
fi
`,
    test: elfTest('performous'),
  },
});
