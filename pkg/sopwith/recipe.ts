import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'sopwith',
  version: '2.9.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Classic 2D side-scrolling biplane combat game\n SDL Sopwith is a port of the classic 1984 DOS game Sopwith, featuring biplane dogfights, bombing runs, and multiplayer support.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://fragglet.github.io/sdl-sopwith/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/fragglet/sdl-sopwith.git#sdl-sopwith-{version}',
  build_deps: ['sdl2'],
  deps: ['sdl2'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64)
    HOST_TRIPLE="aarch64-linux-android"
    CC_BIN="\${NDK_BIN}/aarch64-linux-android24-clang"
    ;;
  arm)
    HOST_TRIPLE="armv7a-linux-androideabi"
    CC_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang"
    ;;
  x86_64)
    HOST_TRIPLE="x86_64-linux-android"
    CC_BIN="\${NDK_BIN}/x86_64-linux-android24-clang"
    ;;
  i686)
    HOST_TRIPLE="i686-linux-android"
    CC_BIN="\${NDK_BIN}/i686-linux-android24-clang"
    ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
autoreconf -fi
CC="\${CC_BIN}" \\
AR="\${NDK_BIN}/llvm-ar" \\
RANLIB="\${NDK_BIN}/llvm-ranlib" \\
STRIP="\${NDK_BIN}/llvm-strip" \\
CFLAGS="-O2 \${CFLAGS:-}" \\
LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}" \\
PKG_CONFIG_LIBDIR="\${PREFIX}/lib/pkgconfig" \\
./configure \\
  --host="\${HOST_TRIPLE}" \\
  --prefix="\${PREFIX}" \\
  --with-hiscores-path=""
`,
    make: `make -j4
`,
    install: `make install DESTDIR="\${DESTDIR}" || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/sopwith" 2>/dev/null || true
fi
`,
    test: elfTest('sopwith'),
  },
});
