import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'ascii-patrol',
  version: '1.7',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::arcade', 'interface::x11', 'role::program'],
  description:
    'ASCII Moon Patrol arcade game\n ASCII Patrol is a fast-paced ASCII-art tribute to the classic Moon Patrol arcade game, featuring custom fonts, chiptune music, and X11/PulseAudio support.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/msokalski/ascii-patrol',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/msokalski/ascii-patrol.git#{version}',
  formats: ['apt'],
  build_deps: ['libx11', 'libxi', 'libxfixes', 'pulseaudio'],
  deps: ['libx11', 'libxi', 'libxfixes', 'pulseaudio'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    make: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CXX_BIN="\${NDK_BIN}/aarch64-linux-android24-clang++" ;;
  arm) CXX_BIN="\${NDK_BIN}/armv7a-linux-androideabi24-clang++" ;;
  x86_64) CXX_BIN="\${NDK_BIN}/x86_64-linux-android24-clang++" ;;
  i686) CXX_BIN="\${NDK_BIN}/i686-linux-android24-clang++" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
TARGET_ARCH="" make -j4 \\
  CXX="\${CXX_BIN}" \\
  LD="\${CXX_BIN}" \\
  CXXFLAGS="-Wno-multichar -Wno-c++11-narrowing -O3 -D NIX -I\${PREFIX}/include \${CXXFLAGS:-}" \\
  LDFLAGS="-L\${PREFIX}/lib \${LDFLAGS:-}" \\
  LIBS="-L\${PREFIX}/lib -lX11 -lXi -lpulse"
`,
    install: `install -Dm755 asciipat "\${DESTDIR}\${PREFIX}/bin/asciipat"
ln -sf asciipat "\${DESTDIR}\${PREFIX}/bin/ascii-patrol"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/asciipat" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/asciipat" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/asciipat"
elif [ -x "\${PREFIX}/bin/asciipat" ]; then
  BIN_PATH="\${PREFIX}/bin/asciipat"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: asciipat executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
`,
  },
});
