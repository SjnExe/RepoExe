import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'tanglet',
  version: '1.6.9',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::puzzle', 'game::word', 'uitoolkit::qt', 'interface::x11', 'role::program'],
  description:
    'Single player word finding game\n Tanglet is a single player word finding game based on Boggle. The object of the game\n is to list as many words as you can before the time runs out.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://gottcode.org/tanglet/',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://github.com/gottcode/tanglet.git#v{version}',
  build_deps: [
    'qt6-qtbase',
    'qt6-qtbase-cross-tools',
    'qt6-qtbase-gtk-platformtheme',
    'qt6-qttools',
    'qt6-qttools-cross-tools',
    'zlib',
  ],
  deps: ['qt6-qtbase', 'zlib'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `set -e
export SCCACHE_DISABLE=1
mkdir -p build-host
/usr/bin/g++ -std=c++17 -O2 -fPIC \\
  -I"\${PREFIX}/opt/qt6/cross/include/qt6" \\
  -I"\${PREFIX}/opt/qt6/cross/include/qt6/QtCore" \\
  tools/wordlist.cpp -o build-host/wordlist \\
  -L"\${PREFIX}/opt/qt6/cross/lib" -Wl,-rpath,"\${PREFIX}/opt/qt6/cross/lib" -lQt6Core -lz
/usr/bin/g++ -std=c++17 -O2 -fPIC \\
  -I"\${PREFIX}/opt/qt6/cross/include/qt6" \\
  -I"\${PREFIX}/opt/qt6/cross/include/qt6/QtCore" \\
  tools/dice.cpp -o build-host/dice \\
  -L"\${PREFIX}/opt/qt6/cross/lib" -Wl,-rpath,"\${PREFIX}/opt/qt6/cross/lib" -lQt6Core -lz
sed -i '/^add_subdirectory(tools)/d' CMakeLists.txt
sed -i \\
  -e "s|\\\$<SHELL_PATH:\\\$<TARGET_FILE:wordlist>>|$(pwd)/build-host/wordlist|g" \\
  -e "s|\\\$<SHELL_PATH:\\\$<TARGET_FILE:dice>>|$(pwd)/build-host/dice|g" \\
  CMakeLists.txt
grep -q "build-host/wordlist" CMakeLists.txt
grep -q "build-host/dice" CMakeLists.txt

NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) TRIPLE="aarch64-linux-android24"; CMAKE_PROC="aarch64" ;;
  arm) TRIPLE="armv7a-linux-androideabi24"; CMAKE_PROC="armv7-a" ;;
  x86_64) TRIPLE="x86_64-linux-android24"; CMAKE_PROC="x86_64" ;;
  i686) TRIPLE="i686-linux-android24"; CMAKE_PROC="i686" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
cmake -B build -G Ninja \\
  -DCMAKE_SYSTEM_NAME=Linux \\
  -DCMAKE_SYSTEM_PROCESSOR="\${CMAKE_PROC}" \\
  -DCMAKE_C_COMPILER="\${NDK_BIN}/\${TRIPLE}-clang" \\
  -DCMAKE_CXX_COMPILER="\${NDK_BIN}/\${TRIPLE}-clang++" \\
  -DCMAKE_AR="\${NDK_BIN}/llvm-ar" \\
  -DCMAKE_RANLIB="\${NDK_BIN}/llvm-ranlib" \\
  -DCMAKE_STRIP="\${NDK_BIN}/llvm-strip" \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH_MODE_PROGRAM=NEVER \\
  -DCMAKE_FIND_ROOT_PATH_MODE_LIBRARY=ONLY \\
  -DCMAKE_FIND_ROOT_PATH_MODE_INCLUDE=ONLY \\
  -DCMAKE_FIND_ROOT_PATH_MODE_PACKAGE=ONLY \\
  -DCMAKE_PREFIX_PATH="\${PREFIX}" \\
  -DQT_HOST_PATH="\${PREFIX}/opt/qt6/cross" \\
  -DCMAKE_C_FLAGS="\${CFLAGS:-} -I\${PREFIX}/include" \\
  -DCMAKE_CXX_FLAGS="\${CXXFLAGS:-} -I\${PREFIX}/include" \\
  -DCMAKE_EXE_LINKER_FLAGS="-L\${PREFIX}/lib -Wl,-rpath=\${PREFIX}/lib"
`,
    make: `ninja -C build -j4
`,
    install: `set -e
DESTDIR="\${DESTDIR}" ninja -C build install
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/tanglet" 2>/dev/null || true
fi
`,
    test: elfTest(
      'tanglet',
      `if [ -e "\${PREFIX}/lib/libQt6Widgets.so.6" ] || [ -e "\${PREFIX}/lib/libQt6Widgets.so" ]; then
  QT_QPA_PLATFORM=offscreen LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" --version >/dev/null
fi`,
    ),
  },
});
