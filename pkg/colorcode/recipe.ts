import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'colorcode',
  version: '0.8.7',
  revision: 1,
  auto_update: false,
  component: 'gui',
  section: 'games',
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
  build_deps: ['qt5-qtbase', 'qt5-qtbase-cross-tools', 'qt5-qttools-cross-tools'],
  deps: ['qt5-qtbase'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `set -e
NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TRIPLE="aarch64-linux-android24"; BARE_TRIPLE="aarch64-linux-android" ;;
  arm) TRIPLE="armv7a-linux-androideabi24"; BARE_TRIPLE="armv7a-linux-androideabi" ;;
  x86_64) TRIPLE="x86_64-linux-android24"; BARE_TRIPLE="x86_64-linux-android" ;;
  i686) TRIPLE="i686-linux-android24"; BARE_TRIPLE="i686-linux-android" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
QMAKE_BIN="$PWD/.qmake-bin"
mkdir -p "$QMAKE_BIN"
printf '#!/bin/sh\\nexec "%s" "$@"\\n' "\${NDK_BIN}/\${TRIPLE}-clang" > "$QMAKE_BIN/\${BARE_TRIPLE}-clang"
printf '#!/bin/sh\\nexec "%s" "$@"\\n' "\${NDK_BIN}/\${TRIPLE}-clang++" > "$QMAKE_BIN/\${BARE_TRIPLE}-clang++"
chmod +x "$QMAKE_BIN/\${BARE_TRIPLE}-clang" "$QMAKE_BIN/\${BARE_TRIPLE}-clang++"
if [ "$BARE_TRIPLE" = "armv7a-linux-androideabi" ]; then
  cp "$QMAKE_BIN/\${BARE_TRIPLE}-clang" "$QMAKE_BIN/arm-linux-androideabi-clang"
  cp "$QMAKE_BIN/\${BARE_TRIPLE}-clang++" "$QMAKE_BIN/arm-linux-androideabi-clang++"
fi
export PATH="$QMAKE_BIN:\${PREFIX}/opt/qt/cross/bin:\${NDK_BIN}:\${PATH}"
export CC="\${NDK_BIN}/\${TRIPLE}-clang"
export CXX="\${NDK_BIN}/\${TRIPLE}-clang++"
"\${PREFIX}/opt/qt/cross/bin/qmake" src/colorcode.pro \\
  -spec "\${PREFIX}/lib/qt/mkspecs/termux-cross" \\
  "QMAKE_CC=\${CC}" \\
  "QMAKE_CXX=\${CXX}" \\
  "QMAKE_LINK=\${CXX}" \\
  "QMAKE_LINK_SHLIB=\${CXX}" \\
  "QMAKE_AR=\${NDK_BIN}/llvm-ar cqs" \\
  "QMAKE_NM=\${NDK_BIN}/llvm-nm -P" \\
  "QMAKE_OBJCOPY=\${NDK_BIN}/llvm-objcopy" \\
  "QMAKE_PKG_CONFIG=pkg-config" \\
  "QMAKE_STRIP=\${NDK_BIN}/llvm-strip" \\
  "PREFIX=\${PREFIX}"
`,
    make: `make -j4
`,
    install: `set -e
install -Dm755 colorcode "\${DESTDIR}\${PREFIX}/bin/colorcode"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/colorcode" 2>/dev/null || true
fi
`,
    test: elfTest(
      'colorcode',
      `if [ -e "\${PREFIX}/lib/libQt5Widgets.so.5" ] || [ -e "\${PREFIX}/lib/libQt5Widgets.so" ]; then
  QT_QPA_PLATFORM=offscreen LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" --help >/dev/null
fi`,
    ),
  },
});
