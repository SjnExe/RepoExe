import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'jumpnbump',
  version: '1.70',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Cute multiplayer platformer game with bunnies\n Jump n Bump is a multiplayer arcade game where players control cute bunnies and try to jump on each other heads to score points.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://gitlab.com/LibreGames/jumpnbump',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.com/LibreGames/jumpnbump.git#{version}',
  build_deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'bzip2', 'zlib'],
  deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'bzip2', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CC_BIN="\${NDK_BIN}/aarch64-linux-android24-clang" ;;
  arm) CC_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang" ;;
  x86_64) CC_BIN="\${NDK_BIN}/x86_64-linux-android24-clang" ;;
  i686) CC_BIN="\${NDK_BIN}/i686-linux-android24-clang" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
SDL_CFLAGS="$(pkg-config --cflags sdl2 2>/dev/null || echo "-I\${PREFIX}/include/SDL2")"
SDL_LIBS="$(pkg-config --libs sdl2 2>/dev/null || echo "-L\${PREFIX}/lib -lSDL2")"
# Build modify tools for host first so data/jumpbump.dat can be generated
make -C modify TARGET_ARCH="" CC=gcc CFLAGS="-O2 -Wall" LDFLAGS=""
make -C data TARGET_ARCH=""
# Clean host modify objects/binaries so NDK rebuilds them for target
make -C modify clean TARGET_ARCH=""
rm -f gobpack jnbpack jnbunpack
make -j4 \\
  TARGET_ARCH="" \\
  SYSINSTALL=1 \\
  PREFIX="\${PREFIX}" \\
  GAMEDATADIR="\${PREFIX}/share/games" \\
  CC="\${CC_BIN}" \\
  SDL_CFLAGS="\${SDL_CFLAGS}" \\
  SDL_LIBS="\${SDL_LIBS}" \\
  CFLAGS="-Wall -O2 -ffast-math -funroll-loops -fno-common -Dstricmp=strcasecmp -Dstrnicmp=strncasecmp -DNDEBUG -DUSE_SDL -DUSE_NET -DZLIB_SUPPORT -DBZLIB_SUPPORT -DGAMEDATADIR=\\\\\\"\${PREFIX}/share/games\\\\\\" \${SDL_CFLAGS} -I." \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}"
`,
    install: `make install \\
  TARGET_ARCH="" \\
  SYSINSTALL=1 \\
  DESTDIR="\${DESTDIR}" \\
  PREFIX="\${PREFIX}" \\
  GAMEDATADIR="\${PREFIX}/share/games" || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  for bin in jumpnbump gobpack jnbpack jnbunpack; do
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${bin}" 2>/dev/null || true
  done
fi
`,
    test: elfTest('jumpnbump'),
  },
});
