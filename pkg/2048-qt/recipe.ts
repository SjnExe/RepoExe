import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: '2048-qt',
  version: '0.1.6',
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
    '2048 puzzle game implemented in Qt\n 2048-Qt is a cross-platform implementation of the popular 2048 sliding block puzzle\n game using Qt5 and QML/QtQuick.',
  license: 'MIT',
  homepage: 'https://github.com/xiaoyong/2048-Qt',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/xiaoyong/2048-Qt.git#v{version}',
  formats: ['apt'],
  build_deps: ['qt5-qtbase', 'qt5-qtdeclarative', 'qt5-qtquickcontrols'],
  deps: ['qt5-qtbase', 'qt5-qtdeclarative', 'qt5-qtquickcontrols'],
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
qmake 2048-qt.pro \\
  "QMAKE_CC=\${CC}" \\
  "QMAKE_CXX=\${CXX}" \\
  "QMAKE_LINK=\${CXX}" \\
  "PREFIX=\${PREFIX}"
`,
    make: `make -j4
`,
    install: `install -Dm755 2048-qt "\${DESTDIR}\${PREFIX}/bin/2048-qt"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/2048-qt" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/2048-qt" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/2048-qt"
elif [ -x "\${PREFIX}/bin/2048-qt" ]; then
  BIN_PATH="\${PREFIX}/bin/2048-qt"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: 2048-qt executable not found in staged package or PREFIX" >&2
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
