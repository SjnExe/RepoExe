import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'typespeed',
  version: '0.6.5',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'tui',
  tags: ['game::typing', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    "Test your typing speed and get your fingers' CPS\n Words fly across the screen and you must type them before they reach the other side.",
  license: 'GPL-2.0-or-later',
  homepage: 'https://typespeed.sourceforge.net/',
  maintainer: '@SjnExe',
  build_system: 'autotools',
  source: 'http://deb.debian.org/debian/pool/main/t/typespeed/typespeed_{version}.orig.tar.gz',
  sha256: '5c860385ceed8a60f13217cc0192c4c2b4705c3e80f9866f7d72ff306eb72961',
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  phases: {
    prepare: `sed -i 's/^CC = gcc$/CC = @CC@/' src/Makefile.in testsuite/Makefile.in
for f in config.sub config.guess; do
  if [ -f "/usr/share/misc/$f" ]; then
    cp -f "/usr/share/misc/$f" "$f"
  else
    cp -f /usr/share/automake-*/"$f" "$f" 2>/dev/null || true
  fi
done
`,
    configure: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24"; HOST_TRIPLE="aarch64-linux-android" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24"; HOST_TRIPLE="arm-linux-androideabi" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24"; HOST_TRIPLE="x86_64-linux-android" ;;
  i686) CLANG_PREFIX="i686-linux-android24"; HOST_TRIPLE="i686-linux-android" ;;
esac
export CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
export CFLAGS="\${CFLAGS} -fcommon -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw"
export LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib"
export LIBS="-lncursesw"
./configure --host="\${HOST_TRIPLE}" --prefix="\${PREFIX}" --disable-nls \\
  ac_cv_func_malloc_0_nonnull=yes \\
  ac_cv_func_realloc_0_nonnull=yes
`,
    make: `make -j4
`,
    install: `make DESTDIR="\${DESTDIR}" install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/typespeed" 2>/dev/null || true
fi
`,
    test: elfTest('typespeed'),
  },
});
