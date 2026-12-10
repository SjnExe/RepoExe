import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'leela-zero',
  version: '0.17',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'main',
  section: 'games',
  priority: 'optional',
  interface: 'cli',
  tags: ['game::board', 'interface::commandline', 'role::program', 'implemented-in::c++'],
  description:
    'Go engine with no human-provided knowledge, modeled after AlphaGo Zero\n GTP-compatible Go engine powered by deep neural networks and Monte Carlo tree search.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://github.com/gcp/leela-zero',
  maintainer: '@SjnExe',
  build_system: 'cmake',
  source: 'https://github.com/gcp/leela-zero.git#v{version}',
  formats: ['apt'],
  build_deps: ['boost', 'boost-headers', 'eigen', 'zlib', 'opencl-headers', 'ocl-icd'],
  deps: ['boost', 'zlib', 'ocl-icd'],
  heavy_build: true,
  resources: {
    zram: 0,
    swap: 2,
    tmpfs: 2,
  },
  phases: {
    configure: `sed -i 's/-march=native//g; /add_subdirectory.*gtest/d; s/CMAKE_CXX_STANDARD 14/CMAKE_CXX_STANDARD 17/g; s/-std=c++14/-std=c++17/g' CMakeLists.txt
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) ANDROID_ABI="arm64-v8a" ;;
  arm) ANDROID_ABI="armeabi-v7a" ;;
  x86_64) ANDROID_ABI="x86_64" ;;
  i686) ANDROID_ABI="x86" ;;
esac
cmake -B build -G Ninja \\
  -DCMAKE_TOOLCHAIN_FILE="\${NDK:-/opt/android-ndk}/build/cmake/android.toolchain.cmake" \\
  -DANDROID_ABI="\${ANDROID_ABI}" \\
  -DANDROID_PLATFORM=android-24 \\
  -DCMAKE_BUILD_TYPE=Release \\
  -DCMAKE_CXX_STANDARD=17 \\
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \\
  -DCMAKE_INSTALL_PREFIX="\${PREFIX}" \\
  -DCMAKE_PREFIX_PATH="\${PREFIX}" \\
  -DCMAKE_FIND_ROOT_PATH="\${PREFIX}" \\
  -DCMAKE_CXX_FLAGS="\${CXXFLAGS} -std=c++17 -D_LIBCPP_ENABLE_CXX17_REMOVED_UNARY_BINARY_FUNCTION -I\${PREFIX}/include/eigen3" \\
  -DCMAKE_EXE_LINKER_FLAGS="-Wl,-rpath=\${PREFIX}/lib" \\
  -DUSE_CPU_ONLY=1
`,
    make: `cmake --build build -j4 --target leelaz
`,
    install: `set -e
install -Dm755 build/leelaz "\${DESTDIR}\${PREFIX}/bin/leelaz"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/leelaz" 2>/dev/null || true
fi
`,
    test: `BIN_PATH="$(command -v leelaz 2>/dev/null || true)"
if [ -z "$BIN_PATH" ] && [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/leelaz" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/leelaz"
elif [ -z "$BIN_PATH" ] && [ -x "\${PREFIX}/bin/leelaz" ]; then
  BIN_PATH="\${PREFIX}/bin/leelaz"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: leelaz executable not found" >&2
  exit 1
fi
env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH" | awk -F: '/Machine:/ {print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && echo "$ELF_MACHINE" | grep -qi "X86-64"; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && echo "$ELF_MACHINE" | grep -qi "AArch64"; }; then
  if [ -e "\${PREFIX}/lib/libboost_program_options.so" ]; then
    LD_LIBRARY_PATH="\${PREFIX}/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}" "$BIN_PATH" --help >/dev/null
  fi
fi
`,
  },
});
