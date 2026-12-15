import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'cdogs-sdl',
  version: '2.5.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Classic overhead run-and-gun game\n C-Dogs SDL is a classic overhead run-and-gun game, supporting solo and co-op/deathmatch multiplayer modes, custom campaigns, and destructible environments.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://cxong.github.io/cdogs-sdl/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/cxong/cdogs-sdl.git#{version}',
  build_deps: ['sdl2', 'sdl2-mixer', 'sdl2-image'],
  deps: ['sdl2', 'sdl2-mixer', 'sdl2-image'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    prepare: `find . -name CMakeLists.txt -exec sed -i -E 's/-Werror([^=[:alnum:]_-]|$)/\\1/g' {} +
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
  -DBUILD_EDITOR=OFF \\
  -DCDOGS_DATA_DIR="\${PREFIX}/" \\
  -DSDL2_INCLUDE_DIR="\${PREFIX}/include/SDL2" \\
  -DSDL2_LIBRARY="\${PREFIX}/lib/libSDL2.so" \\
  -DCMAKE_C_FLAGS="-Wno-error"
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/cdogs-sdl" 2>/dev/null || true
fi
`,
    test: elfTest('cdogs-sdl'),
  },
});
