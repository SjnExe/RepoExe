import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'crispy-doom',
  version: '7.2',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Limit-removing enhanced-resolution Doom source port\n Crispy Doom is a friendly fork of Chocolate Doom that provides a higher display resolution, removes the static limits of the Doom engine, and offers further optional visual, tactical and physical enhancements while remaining entirely config file, savegame, netplay and demo compatible with the original.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://github.com/fabiangreffrath/crispy-doom',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/fabiangreffrath/crispy-doom.git#crispy-doom-{version}',
  build_deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'libpng', 'libsamplerate', 'fluidsynth', 'zlib'],
  deps: ['sdl2', 'sdl2-mixer', 'sdl2-net', 'libpng', 'libsamplerate', 'fluidsynth', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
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
  --prefix="\${PREFIX}"
`,
    make: `make -j4
`,
    install: `make install DESTDIR="\${DESTDIR}" || exit $?
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  for bin in crispy-doom crispy-doom-setup crispy-heretic crispy-heretic-setup crispy-hexen crispy-hexen-setup crispy-strife crispy-strife-setup crispy-server; do
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/\${bin}" 2>/dev/null || true
  done
fi
`,
    test: elfTest('crispy-doom'),
  },
});
