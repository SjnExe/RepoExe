import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'mrboom',
  version: '5.3',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    '8-player Bomberman clone with SDL2\n Mr.Boom is an 8-player Bomberman clone featuring multiple arenas, power-ups, AI bots, and netplay.',
  license: 'MIT',
  homepage: 'https://github.com/libretro/mrboom-libretro',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/libretro/mrboom-libretro.git#{version}',
  build_deps: ['sdl2', 'sdl2-mixer', 'libminizip'],
  deps: ['sdl2', 'sdl2-mixer', 'libminizip'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    prepare: `git submodule update --init --recursive
`,
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64)
    CC_BIN="\${NDK_BIN}/aarch64-linux-android24-clang"
    CXX_BIN="\${NDK_BIN}/aarch64-linux-android24-clang++"
    ;;
  arm)
    CC_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang"
    CXX_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang++"
    ;;
  x86_64)
    CC_BIN="\${NDK_BIN}/x86_64-linux-android24-clang"
    CXX_BIN="\${NDK_BIN}/x86_64-linux-android24-clang++"
    ;;
  i686)
    CC_BIN="\${NDK_BIN}/i686-linux-android24-clang"
    CXX_BIN="\${NDK_BIN}/i686-linux-android24-clang++"
    ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
export CFLAGS="-O2 -I\${PREFIX}/include -I\${PREFIX}/include/SDL2 -I\${PREFIX}/include/minizip \${CFLAGS:-}"
export CXXFLAGS="-O2 -I\${PREFIX}/include -I\${PREFIX}/include/SDL2 -I\${PREFIX}/include/minizip \${CXXFLAGS:-}"
export LDFLAGS="-L\${PREFIX}/lib -lSDL2 -lSDL2_mixer -lminizip -lm \${LDFLAGS:-}"
make -j4 \\
  TARGET_ARCH="" \\
  LIBSDL2=1 \\
  CC="\${CC_BIN}" \\
  CXX="\${CXX_BIN}" \\
  mrboom
`,
    install: `install -Dm755 mrboom "\${DESTDIR}\${PREFIX}/bin/mrboom" || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/mrboom" 2>/dev/null || true
fi
`,
    test: elfTest('mrboom'),
  },
});
