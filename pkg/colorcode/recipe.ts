import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'colorcode',
  version: '0.8.7',
  revision: 1,
  auto_update: false,
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::board', 'game::puzzle', 'uitoolkit::qt', 'interface::x11', 'role::program'],
  description:
    'Advanced MasterMind code-breaking game\n ColorCode is a free, advanced MasterMind clone with lots of different game variants,\n from the very easy up to really challenging ones.',
  license: 'GPL-3.0-or-later',
  homepage: 'http://colorcode.laebisch.com/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'http://colorcode.laebisch.com/download/ColorCode-{version}.tar.gz',
  sha256: '10d6bb0ab532e603c30caf7fafc5541fa1de5c31f2e154ebc6e1bed410de182a',
  formats: ['apt'],
  build_deps: ['qt5-qtbase'],
  deps: ['qt5-qtbase'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TRIPLE="aarch64-linux-android24" ;;
  arm) TRIPLE="armv7a-linux-androideabi24" ;;
  x86_64) TRIPLE="x86_64-linux-android24" ;;
  i686) TRIPLE="i686-linux-android24" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
export CC="\${NDK_BIN}/\${TRIPLE}-clang"
export CXX="\${NDK_BIN}/\${TRIPLE}-clang++"
qmake colorcode.pro \\
  "QMAKE_CC=\${CC}" \\
  "QMAKE_CXX=\${CXX}" \\
  "QMAKE_LINK=\${CXX}" \\
  "PREFIX=\${PREFIX}"
`,
    make: `make -j4
`,
    install: `install -Dm755 colorcode "\${DESTDIR}\${PREFIX}/bin/colorcode"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/colorcode" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/colorcode" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/colorcode"
elif [ -x "\${PREFIX}/bin/colorcode" ]; then
  BIN_PATH="\${PREFIX}/bin/colorcode"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: colorcode executable not found in staged package or PREFIX" >&2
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
