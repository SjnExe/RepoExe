import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'gnome-mastermind',
  version: '0.4.0',
  revision: 1,
  auto_update: true,
  update_strategy: 'github_release',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::board', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME Mastermind code-breaking board game\n A GTK3 implementation of the classic Mastermind board game with custom themes and difficulty settings.',
  license: 'GPL-2.0-or-later',
  homepage: 'https://github.com/fargiolas/gnome-mastermind',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source:
    'https://github.com/fargiolas/gnome-mastermind/releases/download/v{version}/gnome-mastermind-{version}.tar.gz',
  formats: ['apt'],
  build_deps: ['gtk3', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk3'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
sed -i '/^[[:space:]]*-D_XOPEN_SOURCE=600$/d' src/Makefile.in
NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64)
    HOST_TRIPLET="aarch64-linux-android"
    CC="\${NDK_BIN}/aarch64-linux-android24-clang"
    ;;
  arm)
    HOST_TRIPLET="armv7a-linux-androideabi"
    CC="\${NDK_BIN}/armv7a-linux-androideabi24-clang"
    ;;
  x86_64)
    HOST_TRIPLET="x86_64-linux-android"
    CC="\${NDK_BIN}/x86_64-linux-android24-clang"
    ;;
  i686)
    HOST_TRIPLET="i686-linux-android"
    CC="\${NDK_BIN}/i686-linux-android24-clang"
    ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
export CC
export AR="\${NDK_BIN}/llvm-ar"
export RANLIB="\${NDK_BIN}/llvm-ranlib"
mkdir -p "\${PREFIX}/bin" "\${PREFIX}/host-bin"
HOST_GLIB_RES=""
if command -v glib-compile-resources >/dev/null 2>&1; then
  HOST_GLIB_RES="$(command -v glib-compile-resources)"
  ln -sf "$HOST_GLIB_RES" "\${PREFIX}/host-bin/glib-compile-resources"
  ln -sf "$HOST_GLIB_RES" "\${PREFIX}/bin/glib-compile-resources"
fi
export PATH="\${PREFIX}/host-bin:\${PATH}"
export CFLAGS="-Wno-error \${CFLAGS:-}"
./configure \\
  --host="\${HOST_TRIPLET}" \\
  --prefix="\${PREFIX}" \\
  --libdir="\${PREFIX}/lib" \\
  --disable-schemas-compile \\
  GLIB_COMPILE_RESOURCES="\${HOST_GLIB_RES}"
`,
    make: `make -j4
`,
    install: `make install DESTDIR="\${DESTDIR}" || exit $?
rm -rf "\${PREFIX}/host-bin"
rm -f "\${PREFIX}/bin/glib-compile-resources" "\${DESTDIR}\${PREFIX}/bin/glib-compile-resources"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gnome-mastermind" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/gnome-mastermind" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/gnome-mastermind"
elif [ -x "\${PREFIX}/bin/gnome-mastermind" ]; then
  BIN_PATH="\${PREFIX}/bin/gnome-mastermind"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: gnome-mastermind executable not found in staged package or PREFIX" >&2
  exit 1
fi
READELF_OUT="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$READELF_OUT"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(printf '%s\\n' "$READELF_OUT" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && [ "$ELF_MACHINE" = "Advanced Micro Devices X86-64" ] && [ -e /system/bin/linker64 ]; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && [ "$ELF_MACHINE" = "AArch64" ] && [ -e /system/bin/linker64 ]; }; then
  env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
fi
`,
  },
});
