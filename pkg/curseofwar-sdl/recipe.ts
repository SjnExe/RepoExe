import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'curseofwar-sdl',
  version: '1.3.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::strategy', 'uitoolkit::sdl', 'interface::x11', 'role::program'],
  description:
    'Fast-paced real-time strategy game (SDL frontend)\n Curse of War is a fast-paced action real-time strategy game where you guide your army across hexagonal maps, capture resources, and conquer enemy citadels.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/a-nikolaev/curseofwar',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/a-nikolaev/curseofwar.git#v{version}',
  formats: ['apt'],
  build_deps: ['sdl'],
  deps: ['sdl'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    prepare: `sed -i '1i #include <netinet/in.h>' network.h network.c client.c
`,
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
TARGET_ARCH="" make -j4 \\
  SDL=yes \\
  CC="\${CC_BIN}" \\
  PREFIX="\${PREFIX}" \\
  INSTALL_DATA="\${PREFIX}/share/curseofwar" \\
  CFLAGS="-Wall -O2 \${SDL_CFLAGS} \${CFLAGS:-}" \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}" \\
  LDLIBS="-lm \${SDL_LIBS}"
`,
    install: `install -Dm755 curseofwar-sdl "\${DESTDIR}\${PREFIX}/bin/curseofwar-sdl"
install -d "\${DESTDIR}\${PREFIX}/share/curseofwar/images"
install -m644 images/* "\${DESTDIR}\${PREFIX}/share/curseofwar/images/"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/curseofwar-sdl" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/curseofwar-sdl" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/curseofwar-sdl"
elif [ -x "\${PREFIX}/bin/curseofwar-sdl" ]; then
  BIN_PATH="\${PREFIX}/bin/curseofwar-sdl"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: curseofwar-sdl executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
ELF_MACHINE="$(printf '%s\\n' "$ELF_HDR" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2; exit}')"
HOST_ARCH="$(uname -m)"
if { [ "$HOST_ARCH" = "x86_64" ] && printf '%s' "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && printf '%s' "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  if [ -e "\${PREFIX}/lib/libSDL.so" ]; then
    LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" -h >/dev/null
  fi
fi
`,
  },
});
