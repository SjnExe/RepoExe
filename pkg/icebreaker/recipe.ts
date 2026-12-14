import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'icebreaker',
  version: '2.2.0',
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
    'Penguin-trapping arcade puzzle game\n IceBreaker is an action-puzzle game similar to Jezzball, where you trap bouncing penguins on an iceberg by drawing lines to slice the playfield.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://mattdm.org/icebreaker/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/mattdm/icebreaker.git#v{version}',
  formats: ['apt'],
  build_deps: ['sdl', 'sdl-mixer'],
  deps: ['sdl', 'sdl-mixer'],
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
SDL_CFLAGS="$(pkg-config --cflags sdl 2>/dev/null || echo "-I\${PREFIX}/include/SDL -D_GNU_SOURCE=1 -D_REENTRANT")"
SDL_LIBS="$(pkg-config --libs sdl 2>/dev/null || echo "-L\${PREFIX}/lib -lSDL")"
make -j4 \\
  CC="\${CC_BIN}" \\
  prefix="\${PREFIX}" \\
  datadir="\${PREFIX}/share" \\
  bindir="\${PREFIX}/bin" \\
  mandir="\${PREFIX}/share/man" \\
  SDL_CFLAGS="\${SDL_CFLAGS}" \\
  SDL_LDFLAGS="\${SDL_LIBS}" \\
  CFLAGS="-Wall -O2 \${SDL_CFLAGS} -DDATAPREFIX=\\"\${PREFIX}/share/icebreaker\\" \${CFLAGS:-}" \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}"
`,
    install: `make install \\
  DESTDIR="\${DESTDIR}" \\
  prefix="\${PREFIX}" \\
  datadir="\${PREFIX}/share" \\
  bindir="\${PREFIX}/bin" \\
  mandir="\${PREFIX}/share/man"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/icebreaker" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/icebreaker" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/icebreaker"
elif [ -x "\${PREFIX}/bin/icebreaker" ]; then
  BIN_PATH="\${PREFIX}/bin/icebreaker"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: icebreaker executable not found in staged package or PREFIX" >&2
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
