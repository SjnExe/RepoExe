import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'bastet',
  version: '0.43.2',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'tui',
  tags: ['game::tetris', 'interface::text-mode', 'uitoolkit::ncurses', 'role::program'],
  description:
    'Bastard Tetris clone for the terminal\n Uses a malicious block chooser algorithm to give you the worst possible piece.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/fph/bastet',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'https://github.com/fph/bastet.git#{version}',
  formats: ['apt'],
  build_deps: ['ncurses', 'boost', 'boost-headers'],
  deps: ['ncurses', 'boost'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 1,
  },
  phases: {
    prepare: `sed -i 's/\$(CXX) -MM/\$(CXX) \$(CXXFLAGS) -MM/' Makefile
sed -i 's|<boost/tr1/tr1/unordered_set>|<boost/unordered_set.hpp>|; s|std::tr1::unordered_set|boost::unordered_set|' BastetBlockChooser.hpp
`,
    make: `NDK="\${NDK:-/opt/android-ndk}"
NDK_BIN="\${NDK}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) CLANG_PREFIX="aarch64-linux-android24" ;;
  arm) CLANG_PREFIX="armv7a-linux-androideabi24" ;;
  x86_64) CLANG_PREFIX="x86_64-linux-android24" ;;
  i686) CLANG_PREFIX="i686-linux-android24" ;;
esac
CXX="\${NDK_BIN}/\${CLANG_PREFIX}-clang++"
TARGET_ARCH="" make -j4 bastet \\
  CXX="\${CXX}" \\
  CXXFLAGS="\${CXXFLAGS} -std=c++11 -DNDEBUG -Wall -I\${PREFIX}/include -I\${PREFIX}/include/ncursesw" \\
  LDFLAGS="\${LDFLAGS} -L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib -lncursesw -lboost_program_options"
`,
    install: `install -Dm755 bastet "\${DESTDIR}\${PREFIX}/bin/bastet"
install -Dm644 bastet.6 "\${DESTDIR}\${PREFIX}/share/man/man6/bastet.6"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/bastet" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v bastet 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/bastet" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/bastet"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/bastet" ]; then
  BIN_PATH="\${PREFIX}/bin/bastet"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: bastet executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  if [ -e "\${PREFIX}/lib/libboost_program_options.so" ]; then
    LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" --help >/dev/null
  fi
fi
`,
  },
});
