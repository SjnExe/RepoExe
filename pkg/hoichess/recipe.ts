import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'hoichess',
  version: '0.22.0',
  revision: 1,
  auto_update: false,
  section: 'games',
  interface: 'cli',
  tags: ['game::board:chess', 'interface::commandline', 'role::program', 'implemented-in::c++'],
  description:
    'XBoard-compatible chess and xiangqi engine\n Includes hoichess (chess) and hoixiangqi (Chinese chess) engines.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://tracker.debian.org/pkg/hoichess',
  maintainer: '@SjnExe',
  build_system: 'make',
  source: 'http://deb.debian.org/debian/pool/main/h/hoichess/hoichess_{version}.orig.tar.gz',
  sha256: '27a431dfc2671156e3180cf99b7b681b85b52e7bbe9776e2b95441bee603cf7a',
  phases: {
    prepare: `sed -i 's/ -lpthread//g' src/build/configure.d/check-pthread.sh src/Makefile
`,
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
CXX="\${NDK_BIN}/\${CLANG_PREFIX}-clang++"
make -j4 compile \\
  CXX="\${CXX}" \\
  CXXFLAGS="\${CXXFLAGS} -O2" \\
  LDFLAGS="\${LDFLAGS}" \\
  prefix="\${PREFIX}"
`,
    install: `set -e
for bin in hoichess hoixiangqi; do
  if [ -x "bin/$bin" ]; then
    install -Dm755 "bin/$bin" "\${DESTDIR}\${PREFIX}/bin/$bin"
  elif [ -x "src/$bin" ]; then
    install -Dm755 "src/$bin" "\${DESTDIR}\${PREFIX}/bin/$bin"
  fi
  if [ -x "\${DESTDIR}\${PREFIX}/bin/$bin" ] && command -v termux-elf-cleaner >/dev/null 2>&1; then
    termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/$bin" 2>/dev/null || true
  fi
done
`,
    test: elfTest('hoichess'),
  },
});
