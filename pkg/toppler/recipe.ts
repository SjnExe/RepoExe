import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'toppler',
  version: '1.3',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Classic Nebulus-style tower climbing platformer\n Tower Toppler is a reimplementation of the classic game Nebulus, where you guide a green creature up revolving sci-fi towers while dodging robotic enemies.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://gitlab.com/roever/toppler',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.com/roever/toppler.git#v{version}',
  build_deps: ['sdl2', 'sdl2-mixer', 'zlib'],
  deps: ['sdl2', 'sdl2-mixer', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    prepare: `sed -i 's/, fname)/, fname.c_str())/g' src/highscore.cc
sed -i '1i #include <algorithm>' src/decl.cc
if ! command -v povray >/dev/null 2>&1 || ! env -u PKG_CONFIG_LIBDIR -u PKG_CONFIG_PATH pkg-config --exists zlib sdl2 libpng SDL2_image 2>/dev/null; then
  sudo apt-get update -qq && sudo apt-get install -y -qq libsdl2-dev libsdl2-image-dev libpng-dev zlib1g-dev povray
fi
`,
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CXX_BIN="\${NDK_BIN}/aarch64-linux-android24-clang++" ;;
  arm) CXX_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang++" ;;
  x86_64) CXX_BIN="\${NDK_BIN}/x86_64-linux-android24-clang++" ;;
  i686) CXX_BIN="\${NDK_BIN}/i686-linux-android24-clang++" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
PKG_CFLAGS_NATIVE="$(env -u PKG_CONFIG_LIBDIR -u PKG_CONFIG_PATH pkg-config --cflags zlib sdl2 libpng SDL2_image)"
PKG_LIBS_NATIVE="$(env -u PKG_CONFIG_LIBDIR -u PKG_CONFIG_PATH pkg-config --libs zlib sdl2 libpng SDL2_image)"
PKG_CONFIG_LIBDIR="\${PREFIX}/lib/pkgconfig" \\
make -j4 \\
  TARGET_ARCH="" \\
  CXX="\${CXX_BIN}" \\
  PKG_CFLAGS_NATIVE="\${PKG_CFLAGS_NATIVE}" \\
  PKG_LIBS_NATIVE="\${PKG_LIBS_NATIVE}" \\
  PREFIX="\${PREFIX}" \\
  BINDIR="\${PREFIX}/bin" \\
  DATADIR="\${PREFIX}/share" \\
  STATEDIR="\${PREFIX}/var/toppler" \\
  LOCALEDIR="\${PREFIX}/share/locale" \\
  MANDIR="\${PREFIX}/share/man" \\
  PKGDATADIR="\${PREFIX}/share/toppler" \\
  CXXFLAGS="-Wall -Wextra -O2 -std=c++17 \${CXXFLAGS:-}" \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}"
`,
    install: `make install \\
  TARGET_ARCH="" \\
  DESTDIR="\${DESTDIR}" \\
  PREFIX="\${PREFIX}" \\
  BINDIR="\${PREFIX}/bin" \\
  DATADIR="\${PREFIX}/share" \\
  STATEDIR="\${PREFIX}/var/toppler" \\
  LOCALEDIR="\${PREFIX}/share/locale" \\
  MANDIR="\${PREFIX}/share/man" \\
  PKGDATADIR="\${PREFIX}/share/toppler" || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/toppler" 2>/dev/null || true
fi
`,
    test: elfTest('toppler'),
  },
});
