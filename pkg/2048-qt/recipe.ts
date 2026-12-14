import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: '2048-qt',
  version: '0.1.6',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::qt', 'interface::x11', 'role::program'],
  description:
    '2048 puzzle game implemented in Qt\n 2048-Qt is a cross-platform implementation of the popular 2048 sliding block puzzle\n game using Qt5 and QML/QtQuick.',
  license: 'MIT',
  homepage: 'https://github.com/xiaoyong/2048-Qt',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/xiaoyong/2048-Qt.git#v{version}',
  build_deps: ['qt5-qtbase', 'qt5-qtbase-cross-tools', 'qt5-qtdeclarative'],
  deps: ['qt5-qtbase', 'qt5-qtdeclarative'],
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
"\${PREFIX}/opt/qt/cross/bin/qmake" 2048-qt.pro \\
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
install -Dm755 2048-qt "\${DESTDIR}\${PREFIX}/bin/2048-qt"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/2048-qt" 2>/dev/null || true
fi
`,
    test: elfTest(
      '2048-qt',
      `if [ -e "\${PREFIX}/lib/libQt5Widgets.so.5" ] || [ -e "\${PREFIX}/lib/libQt5Widgets.so" ]; then
  timeout 3 env QT_QPA_PLATFORM=offscreen LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" >/dev/null 2>&1
  rc=$?
  if [ "$rc" -ne 0 ] && [ "$rc" -ne 124 ]; then
    exit "$rc"
  fi
fi`,
    ),
  },
});
