import { defineRecipe, elfTest } from '@core/types.ts';

export default defineRecipe({
  name: 'gnome-2048',
  version: '50.2',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  component: 'gui',
  section: 'games',
  interface: 'gui',
  tags: ['game::puzzle', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME 2048 sliding tile puzzle game\n Obtain the 2048 tile by sliding and merging matching numbered tiles.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://wiki.gnome.org/Apps/2048',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/gnome-2048.git#{version}',
  build_deps: ['gtk4', 'libadwaita', 'gettext', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtk4', 'libadwaita', 'gettext'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 4,
  },
  phases: {
    prepare: `command -v valac >/dev/null 2>&1 || (sudo apt-get update -qq && sudo apt-get install -yq --no-install-recommends valac)
`,
    configure: `export SCCACHE_DISABLE=1
export XDG_DATA_DIRS="\${PREFIX}/share:\${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
mkdir -p "\${PREFIX}/bin" "\${PREFIX}/lib"
if [ ! -f "\${PREFIX}/lib/libintl.so" ] && [ ! -f "\${PREFIX}/lib/libintl.a" ]; then
  printf 'INPUT(-lbionic_compat)\n' > "\${PREFIX}/lib/libintl.a"
fi
mkdir -p "\${PREFIX}/host-bin"
if command -v glib-compile-resources >/dev/null 2>&1; then
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/host-bin/glib-compile-resources"
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/bin/glib-compile-resources"
fi
export PATH="\${PREFIX}/host-bin:\${PATH}"
export CFLAGS="-Wno-error \${CFLAGS:-}"
CROSS_FILE="/tmp/meson-cross.ini"
if [ -n "\${TMPDIR}" ] && [ -f "\${TMPDIR}/meson-cross.ini" ]; then
  CROSS_FILE="\${TMPDIR}/meson-cross.ini"
fi
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64) RUST_TARGET="aarch64-linux-android" ;;
  arm) RUST_TARGET="armv7-linux-androideabi" ;;
  x86_64) RUST_TARGET="x86_64-linux-android" ;;
  i686) RUST_TARGET="i686-linux-android" ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
RUST_CROSS="\${TMPDIR:-/tmp}/rust-cross.ini"
printf '[binaries]\nrust = [%s, %s, %s]\n' "'rustc'" "'--target'" "'\${RUST_TARGET}'" > "\${RUST_CROSS}"
sed -i "s|'src' / rust_target / meson.project_name()|'src' / '\${RUST_TARGET}' / rust_target / meson.project_name()|" src/meson.build
meson setup build \\
  --cross-file "\${CROSS_FILE}" \\
  --cross-file "\${RUST_CROSS}" \\
  --prefix="\${PREFIX}" \\
  --libdir="\${PREFIX}/lib" \\
  -Dwarning_level=0
`,
    make: `export XDG_DATA_DIRS="\${PREFIX}/share:\${XDG_DATA_DIRS:-/usr/local/share:/usr/share}"
NDK_BIN="\${NDK:-/opt/android-ndk}/toolchains/llvm/prebuilt/linux-x86_64/bin"
case "\${TARGET_ARCH:-aarch64}" in
  aarch64|arm64)
    RUST_TARGET="aarch64-linux-android"
    export CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="\${NDK_BIN}/aarch64-linux-android24-clang"
    export CC_aarch64_linux_android="\${NDK_BIN}/aarch64-linux-android24-clang"
    ;;
  arm)
    RUST_TARGET="armv7-linux-androideabi"
    export CARGO_TARGET_ARMV7_LINUX_ANDROIDEABI_LINKER="\${NDK_BIN}/armv7a-linux-androideabi24-clang"
    export CC_armv7_linux_androideabi="\${NDK_BIN}/armv7a-linux-androideabi24-clang"
    ;;
  x86_64)
    RUST_TARGET="x86_64-linux-android"
    export CARGO_TARGET_X86_64_LINUX_ANDROID_LINKER="\${NDK_BIN}/x86_64-linux-android24-clang"
    export CC_x86_64_linux_android="\${NDK_BIN}/x86_64-linux-android24-clang"
    ;;
  i686)
    RUST_TARGET="i686-linux-android"
    export CARGO_TARGET_I686_LINUX_ANDROID_LINKER="\${NDK_BIN}/i686-linux-android24-clang"
    export CC_i686_linux_android="\${NDK_BIN}/i686-linux-android24-clang"
    ;;
  *) echo "Unsupported TARGET_ARCH: \${TARGET_ARCH}" >&2; exit 1 ;;
esac
export CARGO_BUILD_TARGET="\${RUST_TARGET}"
export PKG_CONFIG_ALLOW_CROSS=1
export GETTEXT_DIR="\${PREFIX}"
export RUSTFLAGS="-L \${PREFIX}/lib -L \${TMPDIR:-/tmp} -l bionic_compat -C link-arg=-Wl,-rpath=\${PREFIX}/lib -C link-arg=-Wl,-rpath-link=\${PREFIX}/lib \${RUSTFLAGS:-}"
ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" meson install -C build --no-rebuild
rm -rf "\${PREFIX}/host-bin"
rm -f "\${PREFIX}/bin/glib-compile-resources" "\${DESTDIR}\${PREFIX}/bin/glib-compile-resources"
if [ ! -x "\${DESTDIR}\${PREFIX}/bin/gnome-2048" ] && [ -x "build/src/gnome-2048" ]; then
  mkdir -p "\${DESTDIR}\${PREFIX}/bin"
  cp -f "build/src/gnome-2048" "\${DESTDIR}\${PREFIX}/bin/gnome-2048"
fi
if [ ! -x "\${DESTDIR}\${PREFIX}/bin/gnome-2048" ]; then
  echo "Error: gnome-2048 binary missing from \${DESTDIR}\${PREFIX}/bin/gnome-2048" >&2
  exit 1
fi
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gnome-2048" 2>/dev/null || true
fi
`,
    test: elfTest('gnome-2048'),
  },
});
