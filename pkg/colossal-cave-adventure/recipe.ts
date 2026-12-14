import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'colossal-cave-adventure',
  version: '1.9',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::adventure', 'interface::commandline', 'role::program', 'implemented-in::c'],
  description:
    'Colossal Cave Adventure (open-adventure)\n Modernized C port of the classic Crowther and Woods text adventure game.',
  license: 'BSD-2-Clause',
  homepage: 'http://www.catb.org/~esr/open-adventure/',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://gitlab.com/esr/open-adventure.git#{version}',
  formats: ['apt'],
  build_deps: ['libedit'],
  deps: ['libedit'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
ARCH_SEL="\${TARGET_ARCH:-aarch64}"
unset TARGET_ARCH
case "\${ARCH_SEL}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CC="\${NDK_BIN}/\${CLANG_PREFIX}-clang"
make -j4 advent \\
  CC="\${CC}" \\
  INC="-I\${PREFIX}/include" \\
  LDFLAGS="\${LDFLAGS}" \\
  LIBS="-L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib -ledit"
`,
    install: `install -Dm755 advent "\${DESTDIR}\${PREFIX}/bin/advent"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/advent" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v advent 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/advent" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/advent"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/advent" ]; then
  BIN_PATH="\${PREFIX}/bin/advent"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: advent executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
`,
  },
});
