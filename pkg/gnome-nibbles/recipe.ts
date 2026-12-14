import { defineRecipe } from '@core/types.ts';

export default defineRecipe({
  name: 'gnome-nibbles',
  version: '4.6.2',
  revision: 1,
  auto_update: true,
  update_strategy: 'git_tag',
  arch: ['aarch64', 'arm', 'x86_64', 'i686'],
  component: 'gui',
  section: 'games',
  priority: 'optional',
  interface: 'gui',
  tags: ['game::arcade', 'uitoolkit::gtk', 'interface::x11', 'role::program'],
  description:
    'GNOME Nibbles snake game\n Guide a worm around a maze while eating bonuses and avoiding walls and other worms.',
  license: 'GPL-3.0-or-later',
  homepage: 'https://wiki.gnome.org/Apps/Nibbles',
  maintainer: '@SjnExe',
  build_system: 'custom',
  source: 'https://gitlab.gnome.org/GNOME/gnome-nibbles.git#{version}',
  formats: ['apt'],
  build_deps: ['gtkmm4', 'gsound', 'desktop-file-utils', 'shared-mime-info'],
  deps: ['gtkmm4', 'gsound'],
  resources: {
    zram: 0,
    swap: 0,
    tmpfs: 2,
  },
  phases: {
    configure: `export SCCACHE_DISABLE=1
mkdir -p "\${PREFIX}/bin"
mkdir -p "\${PREFIX}/host-bin"
if command -v glib-compile-resources >/dev/null 2>&1; then
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/host-bin/glib-compile-resources"
  ln -sf "$(command -v glib-compile-resources)" "\${PREFIX}/bin/glib-compile-resources"
fi
export PATH="\${PREFIX}/host-bin:\${PATH}"
export CFLAGS="-Wno-error \${CFLAGS:-}"
export CXXFLAGS="-Wno-error \${CXXFLAGS:-}"
CROSS_FILE="/tmp/meson-cross.ini"
if [ -n "\${TMPDIR}" ] && [ -f "\${TMPDIR}/meson-cross.ini" ]; then
  CROSS_FILE="\${TMPDIR}/meson-cross.ini"
fi
meson setup build \\
  --cross-file "\${CROSS_FILE}" \\
  --prefix="\${PREFIX}" \\
  --libdir="\${PREFIX}/lib" \\
  -Dwarning_level=0
`,
    make: `ninja -C build -j4
`,
    install: `DESTDIR="\${DESTDIR}" ninja -C build install
rm -rf "\${PREFIX}/host-bin"
rm -f "\${PREFIX}/bin/glib-compile-resources" "\${DESTDIR}\${PREFIX}/bin/glib-compile-resources"
if command -v termux-elf-cleaner >/dev/null 2>&1; then
  termux-elf-cleaner "\${DESTDIR}\${PREFIX}/bin/gnome-nibbles" 2>/dev/null || true
fi
`,
    test: `BIN_PATH=""
if [ -n "\${DESTDIR}" ] && [ -x "\${DESTDIR}\${PREFIX}/bin/gnome-nibbles" ]; then
  BIN_PATH="\${DESTDIR}\${PREFIX}/bin/gnome-nibbles"
elif [ -x "\${PREFIX}/bin/gnome-nibbles" ]; then
  BIN_PATH="\${PREFIX}/bin/gnome-nibbles"
fi
if [ -z "$BIN_PATH" ]; then
  echo "Error: gnome-nibbles executable not found" >&2
  exit 1
fi
READELF_OUT="$(env -u LD_LIBRARY_PATH readelf -h "$BIN_PATH")"
echo "$READELF_OUT"
HOST_ARCH="$(uname -m)"
ELF_MACHINE="$(printf '%s\\n' "$READELF_OUT" | awk -F: '/Machine:/ {gsub(/^[ \\t]+|[ \\t]+$/, "", $2); print $2}')"
if { [ "$HOST_ARCH" = "x86_64" ] && [ "$ELF_MACHINE" = "Advanced Micro Devices X86-64" ]; } || \\
   { { [ "$HOST_ARCH" = "aarch64" ] || [ "$HOST_ARCH" = "arm64" ]; } && [ "$ELF_MACHINE" = "AArch64" ] && [ -e /system/bin/linker64 ]; }; then
  if [ -n "\${DISPLAY:-}" ]; then
    env -u LD_LIBRARY_PATH "$BIN_PATH" --help >/dev/null
  fi
fi
`,
  },
});
