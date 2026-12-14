import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'tetzle',
  version: '3.0.5',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::qt', 'interface::x11', 'role::program'],
  description:
    'Jigsaw puzzle game\n Tetzle is a jigsaw puzzle game that uses tetrominoes for the pieces. Any image\n can be imported and used to create puzzles with a wide range of sizes.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://gottcode.org/tetzle/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/gottcode/tetzle.git#v{version}',
  formats: ['apt'],
  build_deps: ['qt6-qtbase', 'qt6-qttools', 'zlib'],
  deps: ['qt6-qtbase', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) ANDROID_ABI="arm64-v8a" ;;
  arm) ANDROID_ABI="armeabi-v7a" ;;
  x86_64) ANDROID_ABI="x86_64" ;;
  i686) ANDROID_ABI="x86" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
cmake -B build -G Ninja \\
  -DCMAKE_TOOLCHAIN_FILE="\${NDK:-/opt/android-ndk}/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI="\${ANDROID_ABI}" \\
  -DANDROID_PLATFORM=android-24 \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH="\${PREFIX}" \\
  -DCMAKE_PREFIX_PATH="\${PREFIX}"
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/tetzle" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/tetzle" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/tetzle"
elif [ -x "\${PREFIX}/bin/tetzle" ]; then
  BIN_PATH="\${PREFIX}/bin/tetzle"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: tetzle executable not found in staged package or PREFIX" >&2
  exit 1
fi
ELF_HDR="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$ELF_HDR"
ELF_MACHINE="$(printf '%s\\n' "$ELF_HDR" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2; exit}')"
HOST_ARCH="$(uname -m)"
if { [ "$HOST_ARCH" = "x86_64" ] && printf '%s' "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && printf '%s' "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  QT_QPA_PLATFORM=offscreen LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" --version >/dev/null
fi
`,
  },
});
