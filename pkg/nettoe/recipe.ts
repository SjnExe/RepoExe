import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'nettoe',
  version: '1.5.1',
  revision: 2,
  auto_update: false,
  section: 'games',
  interface: 'tui',
  tags: ['game::board', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Networked version of Tic Tac Toe for the console\n Play Tic Tac Toe against the computer, a local friend, or over TCP/IP.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://nettoe.sourceforge.net/',
  maintainer: '@SjnExe',
  build_system: 'autotools',
  source: 'https://salsa.debian.org/games-team/nettoe.git#upstream/{version}',
  build_deps: ['ncurses'],
  deps: ['ncurses'],
  phases: {
    prepare: `python3 - << 'EOF'
import glob

guard = """#ifdef __ANDROID__
#define setuid(x) (0)
#define setgid(x) (0)
#define seteuid(x) (0)
#define setegid(x) (0)
#endif
"""

patched_files = 0
for path in sorted(glob.glob('src/*.c')):
    with open(path, 'r', encoding='utf-8') as f:
        src = f.read()
    # Android seccomp kills setuid/setgid/seteuid/setegid (setresuid/setresgid) with SIGSYS.
    # Define macros after <unistd.h> so libc prototypes remain intact.
    if '#include <unistd.h>' in src:
        src = src.replace('#include <unistd.h>', '#include <unistd.h>\\n' + guard, 1)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(src)
        patched_files += 1
if patched_files == 0:
    raise SystemExit('Expected #include <unistd.h> in nettoe src/*.c, found none')
EOF
`,
    configure: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24"; HOST_TRIPLE="aarch64-linux-android" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24"; HOST_TRIPLE="arm-linux-androideabi" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24"; HOST_TRIPLE="x86_64-linux-android" ;;
  i686) CLANG_PREFIX="i686-linux-android24"; HOST_TRIPLE="i686-linux-android" ;;
esac
export CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
export CFLAGS="\${CFLAGS} -fcommon -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw"
export LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib"
export LIBS="-lncursesw"
./configure --host="\${HOST_TRIPLE}" --prefix="\${PREFIX}" --bindir="\${PREFIX}/bin"
`,
    make: `make -j4
`,
    install: `set -e
make install DESTDIR="\${DESTDIR}"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/nettoe" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v nettoe 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/nettoe" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/nettoe"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/nettoe" ]; then
  BIN_PATH="\${PREFIX}/bin/nettoe"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: nettoe executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
fi
`,
  },
});
